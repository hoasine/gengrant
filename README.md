# GenGrant

**Transparent matching pledges on GenLayer.**

Patrons verify a public campaign URL with AI, then lock GEN to match community contributions. Two-step flow prevents losing pledge funds when AI rejects a campaign.

## Example flow

1. **Patron** — `init_pledge`: AI verifies campaign URL (**no GEN sent**)
2. **Patron** — `fund_pledge`: lock 50 GEN matching pool
3. **Community** — `contribute` GEN to the pledge
4. **Anyone** — `release_match` → community + match sent to beneficiary

## Risk controls

| Risk | Mitigation |
|------|------------|
| Losing GEN on AI reject | Verify first (`init_pledge`), fund second (`fund_pledge`) |
| Fake campaign | AI verifies public campaign URL at init |
| Over-matching | Match capped by locked pledge pool |

## Contract API

| Function | Description |
|----------|-------------|
| `init_pledge` | AI verify campaign (not payable) |
| `fund_pledge` | Lock GEN after verification (payable) |
| `cancel_pledge` | Discard unfunded pledge |
| `contribute` | Add GEN to community pool |
| `release_match` | Send community + match to beneficiary |
| `pause_pledge` / `resume_pledge` | Creator controls |

Demo only — not a regulated charity.
