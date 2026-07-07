# GenGrant

Transparent matching pledges on GenLayer.

GenGrant lets patrons safely match community donations toward verified public campaigns.  
The core model is a two-step flow:

1. `init_pledge` verifies the campaign URL with AI (**no GEN is locked**).
2. `fund_pledge` locks GEN only after verification passes.

This prevents patrons from losing matching funds when a submitted URL is invalid or mismatched.

## Live links

- App: [https://gengrant.vercel.app](https://gengrant.vercel.app)
- Repository: [https://github.com/hoasine/gengrant](https://github.com/hoasine/gengrant)

## How it works

1. **Patron creates a pledge** with campaign metadata and match ratio.
2. **AI verifies the URL** is a valid public fundraising/campaign page.
3. **Patron locks GEN** into the matching pool.
4. **Community contributes** GEN to the same pledge.
5. **Anyone calls `release_match`** to transfer community pool + matched GEN to the beneficiary.

## Why this design

| Risk | Mitigation |
|------|------------|
| Losing GEN on failed AI validation | Verify first (`init_pledge`), fund second (`fund_pledge`) |
| Invalid or misleading campaign links | AI URL verification before activation |
| Unlimited matching liability | Match amount is capped by locked pledge pool |
| Opaque payout logic | Rule-based release with on-chain state transitions |

## Contract API (core)

| Function | Description |
|----------|-------------|
| `init_pledge` | AI verifies campaign URL (not payable) |
| `fund_pledge` | Lock GEN after verification (payable) |
| `cancel_pledge` | Cancel an unfunded pledge |
| `contribute` | Add GEN to community pool |
| `release_match` | Send community pool + matched amount to beneficiary |
| `pause_pledge` / `resume_pledge` | Creator-side lifecycle controls |

## Project structure

```text
contracts/   # GenLayer intelligent contract (Python)
frontend/    # Next.js app (TypeScript)
deploy/      # Deployment scripts
tests/       # Contract tests
```

## Local development

1. Set environment values in `frontend/.env` (see `frontend/.env.example`).
2. Deploy contract and copy address to `NEXT_PUBLIC_CONTRACT_ADDRESS`.
3. Run frontend:

```bash
cd frontend
npm install
npm run dev
```

## Disclaimer

Demo/prototype only. Not a regulated charity platform.
