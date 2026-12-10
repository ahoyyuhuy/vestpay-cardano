# VestPay — streamed payroll on Cardano

VestPay lets a small Cardano team or DAO pay contributors with **streamed
payroll**: the employer locks ADA once, it vests linearly to the contributor,
who can claim the vested portion at any time instead of waiting for a monthly
payday. Unclaimed funds can be recovered by the employer only after a
recovery time set after the schedule ends.

Built for the AlwaysTrue Cardano DevX Hackathon with
[cardano-init](https://github.com/input-output-hk/cardano-init) and
[ContractsLibrary](https://github.com/input-output-hk/contracts-library)
Linear Vesting.

## Team

- Septy Andra (solo) — septyandracn@gmail.com

## How it works

- `on-chain/validators/vestpay.ak` — spending validator wrapping
  ContractsLibrary `validate_claim` / `validate_cancel`.
- Datum: `VestingDatum { beneficiary, locker, vesting, start_time, end_time,
  recovery_time }` (POSIX milliseconds).
- `Claim`: beneficiary withdraws up to the linearly vested amount; the
  unvested remainder must stay locked with the same datum.
- `Cancel`: locker recovers the remainder only after `recovery_time`
  (enforced `> end_time`, so unvested funds cannot be clawed back early).
- `off-chain/src/vesting.ts` — schedule math mirroring the on-chain
  `vested_quantity` (floored, monotonic), with unit tests.
- `frontend/` — preprod schedule viewer with live vested/claimable amounts
  and CIP-30 wallet connect.

## Preprod deployment

- Network: **preprod** (`CARDANO_NETWORK=preprod`)
- VestPay validator script hash:
  `24aca801682b5b5fbd08a0eefe682aa04f4101f29001207ae408fc03`
- VestPay script address (preprod):
  `addr_test1wqj2e2qpdq44khaapzswalng92sy7sgp72gqzgr6usy0cqc6n9tus`
- Policy IDs: none minted by VestPay itself (ADA vesting; the datum can
  carry native assets). The generated gift-card example and its Settings
  gate remain in the repo from the cardano-init template.

> Note: a live preprod lock/claim transaction still needs a funded preprod
> wallet (test ADA from the Cardano faucet). Chain data and submission go
> through the Koios preprod public API
> (`https://preprod.koios.rest/api/v1`) — no API key or signup required.
> `KOIOS_API_TOKEN` is optional, only for higher rate limits.

## Run

```bash
just build      # on-chain (Aiken) + off-chain (MeshJS)
just test       # validator tests + off-chain tests + devnet integration
just frontend   # http://localhost:4173 — preprod schedule viewer
```

No provider key is needed: the default provider is Koios preprod public
API. See `.env.example` for the optional `KOIOS_API_TOKEN`.

## Business angle

Per-schedule SaaS fee for DAOs and remote teams: transparent, auditable
contributor pay without monthly multisig batches, with recovery protection
for the employer and instant access to earned pay for contributors.
