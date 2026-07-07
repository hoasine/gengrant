"""
Direct-mode tests for GenGrant matching pledges (2-step init + fund).

Run: pytest tests/direct/test_gengrant.py -v
"""

import json

import pytest

CONTRACT = "contracts/gengrant.py"

CAMPAIGN_PASS = json.dumps(
    {
        "valid": True,
        "evidence_summary": "Public GoFundMe page for flood relief in the stated region.",
        "reject_reason": None,
    },
    sort_keys=True,
)


@pytest.fixture
def contract(direct_vm, direct_deploy, direct_alice):
    direct_vm.mock_web(r".*", "Flood relief fundraiser — donate to help families rebuild.")
    direct_vm.mock_llm(r".*matching pledge.*", CAMPAIGN_PASS)
    direct_vm.sender = direct_alice
    return direct_deploy(CONTRACT)


class TestInitAndFund:
    def test_init_then_fund(self, contract):
        pledge_id = contract.init_pledge(
            "Flood Match",
            "Match community donations for verified flood relief",
            "https://example.com/flood-campaign",
            "0x00000000000000000000000000000000000000aa",
            100,
        )
        assert pledge_id.startswith("pledge_")
        pledge = contract.get_pledge(pledge_id)
        assert pledge["name"] == "Flood Match"
        assert pledge["status"] == "PENDING_FUND"
        assert pledge["pledge_remaining"] == 0

        contract.fund_pledge(pledge_id, _value=50_000_000_000_000_000_000)
        pledge = contract.get_pledge(pledge_id)
        assert pledge["pledge_remaining"] == 50_000_000_000_000_000_000
        assert pledge["status"] == "ACTIVE"

    def test_cancel_unfunded(self, contract):
        pledge_id = contract.init_pledge(
            "Temp",
            "Test cancel",
            "https://example.com/campaign",
            "0x00000000000000000000000000000000000000aa",
            100,
        )
        contract.cancel_pledge(pledge_id)
        with pytest.raises(Exception):
            contract.get_pledge(pledge_id)


class TestContributeAndRelease:
    def test_contribute_and_release_match(self, contract, direct_bob):
        pledge_id = contract.init_pledge(
            "Relief Match",
            "1:1 match for community flood relief",
            "https://example.com/campaign",
            "0x00000000000000000000000000000000000000bb",
            100,
        )
        contract.fund_pledge(pledge_id, _value=100_000_000_000_000_000_000)
        contract.sender = direct_bob
        contract.contribute(pledge_id, _value=10_000_000_000_000_000_000)
        pledge = contract.get_pledge(pledge_id)
        assert pledge["community_pool"] == 10_000_000_000_000_000_000

        contract.release_match(pledge_id)
        pledge = contract.get_pledge(pledge_id)
        assert pledge["community_pool"] == 0
        assert pledge["total_matched"] == 10_000_000_000_000_000_000
        assert pledge["total_released"] == 20_000_000_000_000_000_000
        assert pledge["pledge_remaining"] == 90_000_000_000_000_000_000
