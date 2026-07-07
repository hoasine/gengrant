# GenGrant

<div align="center">

## Transparent Matching Pledges on GenLayer

| **GenGrant Platform** |
|---|
| **Verify campaign first. Lock GEN second. Match donations transparently on-chain.** |

[![Live App](https://img.shields.io/badge/Live-gengrant.vercel.app-0f172a?style=for-the-badge&logo=vercel)](https://gengrant.vercel.app)
[![Contract](https://img.shields.io/badge/Contract-GenLayer_Python-1f6feb?style=for-the-badge)](#core-contract-api)
[![Frontend](https://img.shields.io/badge/Frontend-Next.js_+_TypeScript-111827?style=for-the-badge)](#project-structure)
[![Network](https://img.shields.io/badge/Network-GenLayer_Studionet-16a34a?style=for-the-badge)](#environment-variables)

</div>

---

## Overview

GenGrant is a transparent matching platform where patrons commit GEN to amplify community donations for verified public campaigns.

The protocol is designed to reduce funding risk with a strict two-step activation flow:

1. `init_pledge` verifies the campaign URL with AI (**no GEN is locked**)
2. `fund_pledge` locks GEN only after verification passes

This means users do not lose pledge capital on failed campaign verification.

## Core Value Proposition

- **Safety-first matching:** verification before funding
- **On-chain transparency:** every contribution and release is auditable
- **Rule-based execution:** release depends on contract state, not discretionary admin actions
- **Bounded liability:** matching is capped by locked pledge capacity

## Protocol Flow

1. **Patron creates pledge metadata** (name, purpose, beneficiary, ratio)
2. **AI validates campaign URL** for legitimacy and relevance
3. **Patron locks GEN pool** via payable funding step
4. **Community contributes GEN** to the same pledge
5. **Anyone triggers `release_match`** to transfer community + matched amount to beneficiary

## Risk Controls

| Risk | Mitigation in GenGrant |
|------|-------------------------|
| Invalid/mismatched campaign URL | AI verification before pool activation |
| Capital loss on failed verification | 2-step flow (`init_pledge` then `fund_pledge`) |
| Over-matching beyond capacity | Match amount capped by remaining locked GEN |
| Opaque payout behavior | Deterministic state transitions and on-chain release trace |

## Core Contract API

| Function | Type | Description |
|----------|------|-------------|
| `init_pledge` | write (non-payable) | AI verifies campaign URL and creates pending pledge |
| `fund_pledge` | write (payable) | Locks GEN and activates pledge |
| `cancel_pledge` | write | Cancels an unfunded pledge |
| `contribute` | write (payable) | Adds GEN to the community pool |
| `release_match` | write | Sends community pool + matched amount to beneficiary |
| `pause_pledge` / `resume_pledge` | write | Creator lifecycle controls |
| `get_pledge` / `list_pledge_ids` | view | Query pledge state |

## Project Structure

```text
contracts/   # GenLayer intelligent contract (Python)
deploy/      # Contract deployment scripts
frontend/    # Next.js application (TypeScript)
tests/       # Contract/integration tests
```

## Environment Variables

Configure in `frontend/.env` (see `frontend/.env.example`):

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_GENLAYER_RPC_URL=https://studio.genlayer.com/api
NEXT_PUBLIC_GENLAYER_CHAIN_ID=61999
NEXT_PUBLIC_GENLAYER_CHAIN_NAME=GenLayer Studionet
NEXT_PUBLIC_GENLAYER_SYMBOL=GEN
```

## Local Development

```bash
cd frontend
npm install
npm run dev
```

Deploy contract first, then update `NEXT_PUBLIC_CONTRACT_ADDRESS`.

## Links

- Live app: [https://gengrant.vercel.app](https://gengrant.vercel.app)
- GitHub: [https://github.com/hoasine/gengrant](https://github.com/hoasine/gengrant)

## Disclaimer

Prototype/demo software. Not financial, legal, or charity compliance advice.
