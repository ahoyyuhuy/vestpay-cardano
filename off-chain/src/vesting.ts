// VestPay schedule math — mirrors ContractsLibrary Linear Vesting
// `vested_quantity` (floored, never over-releases). Times are POSIX ms.

export type VestingSchedule = {
  /** Total lovelace locked for the contributor. */
  totalLovelace: bigint;
  startTime: number;
  endTime: number;
  recoveryTime: number;
};

export function validateSchedule(s: VestingSchedule): void {
  if (s.totalLovelace <= 0n) throw new Error("total must be positive");
  if (!(s.startTime < s.endTime)) throw new Error("start must be before end");
  if (!(s.endTime < s.recoveryTime))
    throw new Error("recovery must be after end");
}

/** Lovelace vested by `now` (POSIX ms). */
export function vestedLovelace(s: VestingSchedule, now: number): bigint {
  validateSchedule(s);
  if (now <= s.startTime) return 0n;
  if (now >= s.endTime) return s.totalLovelace;
  return (
    (s.totalLovelace * BigInt(now - s.startTime)) /
    BigInt(s.endTime - s.startTime)
  );
}

/** Claimable now given what is still locked in the vesting UTxO. */
export function claimableLovelace(
  s: VestingSchedule,
  lockedLovelace: bigint,
  now: number,
): bigint {
  const alreadyClaimed = s.totalLovelace - lockedLovelace;
  const claimable = vestedLovelace(s, now) - alreadyClaimed;
  return claimable > 0n ? claimable : 0n;
}

export type ScheduleStatus = {
  vested: bigint;
  claimable: bigint;
  locked: bigint;
  percentVested: number;
  msUntilEnd: number;
  recoverable: boolean;
};

export function scheduleStatus(
  s: VestingSchedule,
  lockedLovelace: bigint,
  now: number,
): ScheduleStatus {
  const vested = vestedLovelace(s, now);
  return {
    vested,
    claimable: claimableLovelace(s, lockedLovelace, now),
    locked: lockedLovelace,
    percentVested:
      s.totalLovelace === 0n
        ? 0
        : Number((vested * 10000n) / s.totalLovelace) / 100,
    msUntilEnd: Math.max(0, s.endTime - now),
    recoverable: now > s.recoveryTime,
  };
}
