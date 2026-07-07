# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
"""
GenGrant — Transparent matching pledges on GenLayer.

A patron locks GEN and pledges to match community contributions 1:1 (or custom ratio)
for a verified public campaign URL. AI screens the cause page once at creation;
releases are rule-based, not subjective aid judgments.
"""

import json
from dataclasses import dataclass
from genlayer import *
import genlayer.gl.vm as glvm


def _parse_llm_json(raw) -> dict:
    if isinstance(raw, dict):
        return raw
    s = str(raw).strip().replace("```json", "").replace("```", "").strip()
    start, end = s.find("{"), s.rfind("}") + 1
    if start >= 0 and end > start:
        s = s[start:end]
    return json.loads(s)


def _stable_json(data: dict) -> str:
    return json.dumps(data, sort_keys=True)


def _truncate(text: str, limit: int = 8000) -> str:
    if len(text) <= limit:
        return text
    return text[:limit] + "\n...[truncated]"


@gl.evm.contract_interface
class _Recipient:
    class View:
        pass

    class Write:
        pass


@allow_storage
@dataclass
class MatchPledge:
    id: str
    creator: str
    name: str
    purpose: str
    campaign_url: str
    beneficiary: str
    pledge_remaining: u256
    max_match_total: u256
    community_pool: u256
    match_ratio_percent: u256
    total_matched: u256
    total_released: u256
    ai_summary: str
    status: str
    created_at: str


class GenGrant(gl.Contract):
    pledges: TreeMap[str, MatchPledge]
    pledge_counter: u256
    min_contribution: u256

    def __init__(self):
        self.min_contribution = u256(1)

    def _next_pledge_id(self) -> str:
        n = int(self.pledge_counter) + 1
        self.pledge_counter = u256(n)
        creator = gl.message.sender_address
        return f"pledge_{n}_{creator.as_hex[:10]}"

    def _crawl_url_strict(self, url: str) -> str:
        def fetch_page():
            return gl.nondet.web.render(url, mode="text")

        return gl.eq_principle.strict_eq(fetch_page)

    def _parse_verdict_json(self, raw: str) -> dict:
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return {}

    def _validate_campaign_verdict_shape(self, verdict: dict) -> bool:
        valid = verdict.get("valid")
        if valid is not True and valid is not False:
            return False
        summary = str(verdict.get("evidence_summary") or "").strip()
        if valid and len(summary) < 15:
            return False
        if not valid:
            return len(str(verdict.get("reject_reason") or "").strip()) >= 10
        return True

    def _campaign_verdict_agrees(self, leader_d: dict, validator_d: dict) -> bool:
        if leader_d.get("valid") != validator_d.get("valid"):
            return False
        if leader_d.get("valid"):
            return bool(str(leader_d.get("evidence_summary") or "").strip()) == bool(
                str(validator_d.get("evidence_summary") or "").strip()
            )
        return bool(str(leader_d.get("reject_reason") or "").strip()) == bool(
            str(validator_d.get("reject_reason") or "").strip()
        )

    def _ai_verify_campaign(
        self, name: str, purpose: str, campaign_url: str, crawled_blob: str
    ) -> dict:
        def leader_fn() -> str:
            task = f"""
You verify whether a public URL is a legitimate fundraising / charity / relief campaign page
suitable for a transparent matching pledge (not judging individuals).

Pledge name: {name}
Patron purpose: {purpose[:2000]}
Campaign URL: {campaign_url}

Crawled page:
{crawled_blob[:12000]}

Accept if the page is a real public campaign, nonprofit appeal, official relief fund, or
documented community fundraiser that matches the stated purpose/category.

Reject if: 404, empty, unrelated commerce, personal wallet beg with no campaign structure,
or the campaign topic clearly does NOT match the patron purpose (wrong category).

When rejecting for wrong category, set reject_reason starting with "Category mismatch:"
and name both the stated purpose category and what the page is actually about
(e.g. "Category mismatch: purpose says health/hospital but page is an education charity for students").

Respond ONLY with JSON:
{{
  "valid": true,
  "evidence_summary": "factual description of the campaign page",
  "reject_reason": null
}}

If valid is false, reject_reason is required (min 10 chars).
"""
            result = gl.nondet.exec_prompt(task, response_format="json")
            return _stable_json(_parse_llm_json(result))

        def validator_fn(leader_result) -> bool:
            if not isinstance(leader_result, glvm.Return):
                return False
            if not isinstance(leader_result.calldata, str):
                return False
            leader_d = self._parse_verdict_json(leader_result.calldata)
            if not self._validate_campaign_verdict_shape(leader_d):
                return False
            own_d = self._parse_verdict_json(leader_fn())
            if not self._validate_campaign_verdict_shape(own_d):
                return False
            return self._campaign_verdict_agrees(leader_d, own_d)

        raw = glvm.run_nondet_unsafe(leader_fn, validator_fn)
        verdict = json.loads(raw)
        if not self._validate_campaign_verdict_shape(verdict):
            raise gl.vm.UserError("AI campaign verification failed structural validation")
        return verdict

    def _transfer_to(self, recipient: str, amount: u256) -> None:
        if amount == u256(0):
            return
        _Recipient(Address(recipient)).emit_transfer(value=amount, on="finalized")

    @gl.public.write
    def init_pledge(
        self,
        name: str,
        purpose: str,
        campaign_url: str,
        beneficiary: str,
        match_ratio_percent: u256,
    ) -> str:
        """Step 1: AI-verify campaign URL. No GEN sent — safe to retry on failure."""
        if not name.strip():
            raise gl.vm.UserError("pledge name is required")
        if not purpose.strip():
            raise gl.vm.UserError("purpose is required")
        if not campaign_url.strip():
            raise gl.vm.UserError("campaign_url is required")
        if not beneficiary.strip():
            raise gl.vm.UserError("beneficiary address is required")
        ratio = int(match_ratio_percent)
        if ratio <= 0 or ratio > 200:
            raise gl.vm.UserError("match_ratio_percent must be 1-200")

        crawled = self._crawl_url_strict(campaign_url.strip())
        verdict = self._ai_verify_campaign(
            name, purpose, campaign_url, _truncate(crawled)
        )
        if not verdict.get("valid"):
            raise gl.vm.UserError(
                verdict.get("reject_reason")
                or "campaign URL failed AI verification"
            )

        pledge_id = self._next_pledge_id()
        self.pledges[pledge_id] = MatchPledge(
            id=pledge_id,
            creator=str(gl.message.sender_address),
            name=name.strip(),
            purpose=purpose.strip(),
            campaign_url=campaign_url.strip(),
            beneficiary=beneficiary.strip(),
            pledge_remaining=u256(0),
            max_match_total=u256(0),
            community_pool=u256(0),
            match_ratio_percent=match_ratio_percent,
            total_matched=u256(0),
            total_released=u256(0),
            ai_summary=str(verdict.get("evidence_summary", ""))[:2000],
            status="PENDING_FUND",
            created_at=str(int(self.pledge_counter)),
        )
        return pledge_id

    @gl.public.write.payable
    def fund_pledge(self, pledge_id: str) -> None:
        """Step 2: Lock GEN after campaign passed AI verification."""
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        pledge = self.pledges[pledge_id]
        if pledge.status != "PENDING_FUND":
            raise gl.vm.UserError("pledge is not awaiting funding")
        if str(gl.message.sender_address) != pledge.creator:
            raise gl.vm.UserError("only pledge creator can fund")
        v = gl.message.value
        if v == u256(0):
            raise gl.vm.UserError("send GEN to lock your matching pool")
        if v < self.min_contribution:
            raise gl.vm.UserError("matching pool below minimum contribution")

        pledge.pledge_remaining = v
        pledge.max_match_total = v
        pledge.status = "ACTIVE"

    @gl.public.write
    def cancel_pledge(self, pledge_id: str) -> None:
        """Discard an unfunded pledge (no GEN locked yet)."""
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        pledge = self.pledges[pledge_id]
        if pledge.status != "PENDING_FUND":
            raise gl.vm.UserError("only unfunded pledges can be canceled")
        if str(gl.message.sender_address) != pledge.creator:
            raise gl.vm.UserError("only pledge creator can cancel")
        del self.pledges[pledge_id]

    @gl.public.write.payable
    def contribute(self, pledge_id: str) -> None:
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        pledge = self.pledges[pledge_id]
        if pledge.status != "ACTIVE":
            raise gl.vm.UserError("pledge is not active")
        v = gl.message.value
        if v == u256(0):
            raise gl.vm.UserError("send GEN to contribute")
        pledge.community_pool = pledge.community_pool + v

    @gl.public.write
    def release_match(self, pledge_id: str) -> None:
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        pledge = self.pledges[pledge_id]
        if pledge.status != "ACTIVE":
            raise gl.vm.UserError("pledge is not active")
        if pledge.community_pool == u256(0):
            raise gl.vm.UserError("no community contributions to match")

        community = pledge.community_pool
        ratio = int(pledge.match_ratio_percent)
        match_amount = (community * u256(ratio)) // u256(100)
        if match_amount > pledge.pledge_remaining:
            match_amount = pledge.pledge_remaining

        total_release = community + match_amount
        if total_release == u256(0):
            raise gl.vm.UserError("nothing to release")

        pledge.community_pool = u256(0)
        pledge.pledge_remaining = pledge.pledge_remaining - match_amount
        pledge.total_matched = pledge.total_matched + match_amount
        pledge.total_released = pledge.total_released + total_release

        if pledge.pledge_remaining == u256(0):
            pledge.status = "DEPLETED"

        self._transfer_to(pledge.beneficiary, total_release)

    @gl.public.write
    def pause_pledge(self, pledge_id: str) -> None:
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        pledge = self.pledges[pledge_id]
        if str(gl.message.sender_address) != pledge.creator:
            raise gl.vm.UserError("only pledge creator can pause")
        if pledge.status != "ACTIVE":
            raise gl.vm.UserError("only active pledges can be paused")
        pledge.status = "PAUSED"

    @gl.public.write
    def resume_pledge(self, pledge_id: str) -> None:
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        pledge = self.pledges[pledge_id]
        if str(gl.message.sender_address) != pledge.creator:
            raise gl.vm.UserError("only pledge creator can resume")
        if pledge.status != "PAUSED":
            raise gl.vm.UserError("pledge is not paused")
        if pledge.pledge_remaining == u256(0):
            raise gl.vm.UserError("matching pool is depleted")
        pledge.status = "ACTIVE"

    @gl.public.view
    def get_pledge(self, pledge_id: str) -> dict:
        if pledge_id not in self.pledges:
            raise gl.vm.UserError("pledge not found")
        p = self.pledges[pledge_id]
        return {
            "id": p.id,
            "creator": p.creator,
            "name": p.name,
            "purpose": p.purpose,
            "campaign_url": p.campaign_url,
            "beneficiary": p.beneficiary,
            "pledge_remaining": int(p.pledge_remaining),
            "max_match_total": int(p.max_match_total),
            "community_pool": int(p.community_pool),
            "match_ratio_percent": int(p.match_ratio_percent),
            "total_matched": int(p.total_matched),
            "total_released": int(p.total_released),
            "ai_summary": p.ai_summary,
            "status": p.status,
        }

    @gl.public.view
    def list_pledge_ids(self) -> list:
        return list(self.pledges.keys())

    @gl.public.view
    def get_config(self) -> dict:
        return {
            "pledge_count": int(self.pledge_counter),
            "min_contribution": int(self.min_contribution),
        }
