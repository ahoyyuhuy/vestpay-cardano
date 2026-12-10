# VestPay — streamed payroll / contributor vesting

Actors: employer (locker), contributor (beneficiary).
Assets: ADA locked in a vesting UTxO (native assets supported by the datum).
Validator: `vestpay` spending validator wrapping ContractsLibrary Linear
Vesting (`validate_claim` / `validate_cancel`).
Datum: `VestingDatum { beneficiary, locker, vesting, start_time, end_time,
recovery_time }`, times in POSIX milliseconds.
Redeemers: `Claim` (beneficiary, up to the linearly vested amount; the
unvested remainder stays locked with the same datum), `Cancel` (locker,
only after `recovery_time`, recovers the unclaimed remainder).
Invariants: vested amount is floored and monotonic; no claim before start
releases funds; recovery cannot happen at or before `end_time` because
`recovery_time > end_time` is enforced on cancel.
