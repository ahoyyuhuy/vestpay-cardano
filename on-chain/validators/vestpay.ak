use aiken/collection/list
use aiken/interval
use cardano/address.{VerificationKey, from_script}
use cardano/assets
use cardano/transaction.{
  InlineDatum, Input, Output, OutputReference, Transaction, placeholder,
}
use contracts_library/vesting/linear.{validate_cancel, validate_claim}
use contracts_library/vesting/types.{Cancel, Claim, VestedAsset, VestingDatum, VestingRedeemer}

/// VestPay streamed payroll: a thin spending validator over
/// ContractsLibrary Linear Vesting. An employer locks ADA (and optionally
/// native assets) with a VestingDatum naming the contributor (beneficiary),
/// the employer (locker), the linear schedule [start_time, end_time] in
/// POSIX milliseconds, and a recovery_time after which the locker may
/// recover whatever was never claimed. The beneficiary claims the vested
/// portion at any time; the unvested remainder must stay locked in a
/// continuing output with the same datum (enforced by validate_claim).
validator vestpay {
  spend(
    datum: Option<VestingDatum>,
    redeemer: VestingRedeemer,
    own_ref: OutputReference,
    tx: Transaction,
  ) {
    expect Some(datum) = datum
    expect Some(own_input) =
      list.find(tx.inputs, fn(input) { input.output_reference == own_ref })
    when redeemer is {
      Claim -> validate_claim(datum, own_input.output, tx)
      Cancel -> validate_cancel(datum, tx)
    }
  }

  else(_) {
    fail
  }
}

// ------------------------------- TESTS --------------------------------------

const beneficiary_key =
  #"11111111111111111111111111111111111111111111111111111111"

const locker_key = #"44444444444444444444444444444444444444444444444444444444"

const own_script = #"99999999999999999999999999999999999999999999999999999999"

fn test_datum() -> VestingDatum {
  VestingDatum {
    beneficiary: VerificationKey(beneficiary_key),
    locker: VerificationKey(locker_key),
    vesting: [VestedAsset { policy: "", name: "", total: 100_000_000 }],
    start_time: 1000,
    end_time: 2000,
    recovery_time: 3000,
  }
}

fn test_input(value: Int) -> Input {
  Input {
    output_reference: OutputReference {
      transaction_id: #"0000000000000000000000000000000000000000000000000000000000000000",
      output_index: 0,
    },
    output: Output {
      address: from_script(own_script),
      value: assets.from_lovelace(value),
      datum: InlineDatum(test_datum()),
      reference_script: None,
    },
  }
}

fn continuing(value: Int) -> Output {
  Output {
    address: from_script(own_script),
    value: assets.from_lovelace(value),
    datum: InlineDatum(test_datum()),
    reference_script: None,
  }
}

fn run(
  redeemer: VestingRedeemer,
  now: Int,
  outputs: List<Output>,
  signatories: List<ByteArray>,
) -> Bool {
  let input = test_input(100_000_000)
  let tx =
    Transaction {
      ..placeholder,
      inputs: [input],
      outputs,
      validity_range: interval.after(now),
      extra_signatories: signatories,
    }
  vestpay.spend(
    Some(test_datum()),
    redeemer,
    input.output_reference,
    tx,
  )
}

test partial_claim_halfway() {
  // At t=1500 half of 100 ADA has vested; 50 ADA must stay locked.
  run(Claim, 1500, [continuing(50_000_000)], [beneficiary_key])
}

test fail_claim_too_much_halfway() fail {
  run(Claim, 1500, [continuing(40_000_000)], [beneficiary_key])
}

test full_claim_at_end() {
  run(Claim, 2000, [], [beneficiary_key])
}

test fail_claim_by_stranger() fail {
  run(Claim, 2000, [], [locker_key])
}

test fail_claim_before_start_takes_funds() fail {
  run(Claim, 1000, [], [beneficiary_key])
}

test locker_recovers_after_recovery_time() {
  run(Cancel, 3001, [], [locker_key])
}

test fail_recover_before_recovery_time() fail {
  run(Cancel, 2500, [], [locker_key])
}

test fail_recover_by_beneficiary() fail {
  run(Cancel, 3001, [], [beneficiary_key])
}
