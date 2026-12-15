import AsyncStorage from "@react-native-async-storage/async-storage";

export const ACTIVITY_SESSION_STORAGE_KEY = "picklesmart.activity-session.v1";
export const ACTIVITY_SESSION_PERSISTENCE_VERSION = 1;

export type PersistedStateEnvelope<T> = {
  version: number;
  data: T;
};

export interface PersistenceAdapter {
  read<T>(key: string): Promise<PersistedStateEnvelope<T> | null>;
  write<T>(key: string, data: T): Promise<void>;
}

export class PersistenceFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PersistenceFormatError";
  }
}

export function parsePersistedEnvelope<T>(raw: string): PersistedStateEnvelope<T> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new PersistenceFormatError("本機活動資料格式損壞，無法解析 JSON。");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new PersistenceFormatError("本機活動資料格式損壞。");
  }

  const envelope = parsed as Partial<PersistedStateEnvelope<T>>;
  if (envelope.version !== ACTIVITY_SESSION_PERSISTENCE_VERSION || !("data" in envelope)) {
    throw new PersistenceFormatError("本機活動資料版本不相容。");
  }

  return { version: envelope.version, data: envelope.data as T };
}

export class LocalPersistenceAdapter implements PersistenceAdapter {
  async read<T>(key: string): Promise<PersistedStateEnvelope<T> | null> {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return null;

    return parsePersistedEnvelope<T>(raw);
  }

  async write<T>(key: string, data: T): Promise<void> {
    const envelope: PersistedStateEnvelope<T> = {
      version: ACTIVITY_SESSION_PERSISTENCE_VERSION,
      data,
    };
    await AsyncStorage.setItem(key, JSON.stringify(envelope));
  }
}

export const localPersistenceAdapter = new LocalPersistenceAdapter();

export class MemoryPersistenceAdapter implements PersistenceAdapter {
  private readonly values = new Map<string, PersistedStateEnvelope<unknown>>();

  async read<T>(key: string): Promise<PersistedStateEnvelope<T> | null> {
    return (this.values.get(key) as PersistedStateEnvelope<T> | undefined) ?? null;
  }

  async write<T>(key: string, data: T): Promise<void> {
    this.values.set(key, { version: ACTIVITY_SESSION_PERSISTENCE_VERSION, data });
  }

  setRaw(key: string, value: PersistedStateEnvelope<unknown>): void {
    this.values.set(key, value);
  }
}
