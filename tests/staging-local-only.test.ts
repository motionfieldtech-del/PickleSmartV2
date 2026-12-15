import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  variant: { value: "staging" },
  get: vi.fn(async () => "test-token"),
  set: vi.fn(async () => {}),
  del: vi.fn(async () => {}),
}));
vi.mock("expo-constants", () => ({ default: { get expoConfig() { return { extra: { appVariant: mocks.variant.value } }; } } }));
vi.mock("expo-secure-store", () => ({ getItemAsync: mocks.get, setItemAsync: mocks.set, deleteItemAsync: mocks.del }));
vi.mock("react-native", () => ({ Platform: { OS: "android" } }));
vi.mock("@/constants/oauth", () => ({ getApiBaseUrl: () => "https://production.example.test", SESSION_TOKEN_KEY: "test-session", USER_INFO_KEY: "test-user" }));
afterEach(() => { mocks.variant.value = "staging"; vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe("Staging fail-closed and Production helpers", () => {
  it.each(["", "staging", "unknown"])("variant %s never reads or mutates production tokens", async (variant) => {
    mocks.variant.value = variant;
    const auth = await import("../lib/_core/auth");
    expect(await auth.getSessionToken()).toBeNull(); expect(await auth.getUserInfo()).toBeNull();
    await auth.setSessionToken("not-a-real-token"); await auth.removeSessionToken();
    await auth.setUserInfo({ id: 1, openId: "test", name: null, email: null, loginMethod: null, lastSignedIn: new Date() });
    await auth.clearUserInfo();
    expect(mocks.get).not.toHaveBeenCalled(); expect(mocks.set).not.toHaveBeenCalled(); expect(mocks.del).not.toHaveBeenCalled();
  });
  it.each(["/api/test", "https://anything.example/api", "https://production.example.test./api"])("blocks %s before fetch and token access", async (endpoint) => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const api = await import("../lib/_core/api");
    await expect(api.apiCall(endpoint)).rejects.toThrow(/Local-only/);
    expect(await api.establishSession("not-a-real-token")).toBe(false);
    await expect(api.exchangeOAuthCode("fake", "fake")).rejects.toThrow(/Local-only/);
    expect(fetch).not.toHaveBeenCalled(); expect(mocks.get).not.toHaveBeenCalled();
  });
  it("tRPC calls cannot emit requests or read tokens in staging", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const { createTRPCClient } = await import("../lib/trpc");
    await expect(createTRPCClient().banner.get.query()).rejects.toThrow(/Local-only/);
    expect(fetch).not.toHaveBeenCalled(); expect(mocks.get).not.toHaveBeenCalled();
  });
  it("production helper preserves Bearer auth and API request behavior", async () => {
    mocks.variant.value = "production";
    const fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } })); vi.stubGlobal("fetch", fetch);
    const auth = await import("../lib/_core/auth"); const api = await import("../lib/_core/api");
    expect(await auth.getSessionToken()).toBe("test-token");
    expect(await api.apiCall("/api/test")).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith("https://production.example.test/api/test", expect.objectContaining({ credentials: "include", headers: expect.objectContaining({ Authorization: "Bearer test-token" }) }));
  });
});
