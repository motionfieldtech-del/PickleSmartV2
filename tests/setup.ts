import { vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
vi.mock("expo-crypto", () => ({
  randomUUID,
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  digestStringAsync: async (_algorithm: string, value: string) => createHash("sha256").update(value, "utf8").digest("hex"),
}));
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
