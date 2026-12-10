import { afterEach, describe, expect, it } from "vitest";

import { createProvider, loadEnv } from "./node.js";

const KEYS = [
  "CARDANO_NETWORK",
  "INDEXER_URL",
  "KOIOS_API_TOKEN",
  "MNEMONIC",
] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe("provider selection", () => {
  it("defaults to Koios preprod public API with no key", () => {
    process.env.CARDANO_NETWORK = "preprod";
    process.env.MNEMONIC = "test test test";
    delete process.env.INDEXER_URL;
    delete process.env.KOIOS_API_TOKEN;

    const result = loadEnv([]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.env.provider).toEqual({
      kind: "koios",
      network: "preprod",
      token: undefined,
    });
    expect(createProvider(result.env.provider)).toBeTruthy();
  });
});
