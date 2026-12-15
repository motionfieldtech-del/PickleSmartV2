import { PersistenceFormatError, type PersistenceAdapter } from "./persistence-adapter";

/** Stable JSON used for read-back comparison. Array/team order is meaningful. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return `{${Object.keys(object).sort().filter((key) => object[key] !== undefined).map((key) => `${JSON.stringify(key)}:${canonicalJson(object[key])}`).join(",")}}`;
  }
  throw new PersistenceFormatError("資料含有不支援的值；停止保存，不清除原件。");
}

export async function verifiedWrite<T>(adapter: PersistenceAdapter, key: string, value: T) {
  const frozen = JSON.parse(canonicalJson(value)) as T;
  await adapter.write(key, frozen);
  const actual = await adapter.read<T>(key);
  if (!actual || canonicalJson(actual.data) !== canonicalJson(frozen)) {
    throw new PersistenceFormatError(`讀回驗證失敗：${key}。原始資料保留，禁止完成與清理。`);
  }
}

export async function appendVerified<T>(adapter: PersistenceAdapter, key: string, value: T) {
  const existing = await adapter.read<T>(key);
  if (existing) {
    if (canonicalJson(existing.data) !== canonicalJson(value)) throw new PersistenceFormatError("不可變紀錄衝突；不得覆寫原件。");
    return;
  }
  await verifiedWrite(adapter, key, value);
}

/** A failed write stops queued writes. Only an explicit retry can release it. */
export class DurableWriteQueue {
  private tail: Promise<void> = Promise.resolve();
  private failure: unknown = null;
  constructor(private readonly adapter: PersistenceAdapter) {}
  enqueue<T>(key: string, value: T): Promise<void> {
    const frozen = JSON.parse(canonicalJson(value)) as T;
    const result = this.tail.then(async () => {
      if (this.failure) throw this.failure;
      await verifiedWrite(this.adapter, key, frozen);
    });
    this.tail = result.catch((error: unknown) => { this.failure = error; });
    return result;
  }
  async idle() {
    await this.tail;
    if (this.failure) throw this.failure;
  }
  async retry<T>(key: string, value: T) {
    await this.tail;
    await verifiedWrite(this.adapter, key, value);
    this.failure = null;
  }
}
