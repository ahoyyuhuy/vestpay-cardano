import { describe, expect, it } from "vitest";
import {
  claimableLovelace,
  scheduleStatus,
  vestedLovelace,
  type VestingSchedule,
} from "./vesting.js";

const s: VestingSchedule = {
  totalLovelace: 100_000_000n,
  startTime: 1000,
  endTime: 2000,
  recoveryTime: 3000,
};

describe("VestPay schedule", () => {
  it("vests linearly and floors", () => {
    expect(vestedLovelace(s, 1000)).toBe(0n);
    expect(vestedLovelace(s, 1500)).toBe(50_000_000n);
    expect(vestedLovelace(s, 2000)).toBe(100_000_000n);
    expect(vestedLovelace(s, 9999)).toBe(100_000_000n);
  });
  it("claimable accounts for prior claims", () => {
    expect(claimableLovelace(s, 100_000_000n, 1500)).toBe(50_000_000n);
    expect(claimableLovelace(s, 50_000_000n, 1500)).toBe(0n);
    expect(claimableLovelace(s, 50_000_000n, 2000)).toBe(50_000_000n);
  });
  it("status reports percent and recovery", () => {
    const st = scheduleStatus(s, 50_000_000n, 1500);
    expect(st.percentVested).toBe(50);
    expect(st.recoverable).toBe(false);
    expect(scheduleStatus(s, 50_000_000n, 3001).recoverable).toBe(true);
  });
  it("rejects malformed schedules", () => {
    expect(() => vestedLovelace({ ...s, endTime: 1000 }, 1500)).toThrow();
    expect(() => vestedLovelace({ ...s, recoveryTime: 2000 }, 1500)).toThrow();
  });
});
