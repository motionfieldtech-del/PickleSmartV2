import { describe, expect, it } from "vitest";

import {
  ACTIVITY_SESSION_PERSISTENCE_VERSION,
  ACTIVITY_SESSION_STORAGE_KEY,
  MemoryPersistenceAdapter,
  PersistenceFormatError,
  parsePersistedEnvelope,
} from "../lib/persistence-adapter";

describe("V1 local persistence adapter", () => {
  it("writes and reads a versioned activity snapshot", async () => {
    const adapter = new MemoryPersistenceAdapter();
    const snapshot = { rosterConfirmed: true, completedRoundNumbers: [1, 2] };

    await adapter.write(ACTIVITY_SESSION_STORAGE_KEY, snapshot);
    await expect(adapter.read<typeof snapshot>(ACTIVITY_SESSION_STORAGE_KEY)).resolves.toEqual({
      version: ACTIVITY_SESSION_PERSISTENCE_VERSION,
      data: snapshot,
    });
  });

  it("rejects invalid JSON without throwing an untyped parsing error", () => {
    expect(() => parsePersistedEnvelope("not-json")).toThrow(PersistenceFormatError);
  });

  it("rejects missing data and incompatible versions", () => {
    expect(() => parsePersistedEnvelope('{"version":1}')).toThrow(PersistenceFormatError);
    expect(() => parsePersistedEnvelope('{"version":99,"data":{}}')).toThrow(PersistenceFormatError);
  });

  it("preserves a safe fallback when persisted state is absent", async () => {
    const adapter = new MemoryPersistenceAdapter();
    await expect(adapter.read(ACTIVITY_SESSION_STORAGE_KEY)).resolves.toBeNull();
  });
});
