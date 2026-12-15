import { describe, expect, it } from "vitest";

describe("EAS 部署授權", () => {
  it("可透過 Expo 使用者端點驗證部署 token", async () => {
    const token = process.env.EXPO_TOKEN;
    expect(token).toBeTruthy();

    const response = await fetch("https://api.expo.dev/v2/auth/user", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    expect(response.ok).toBe(true);
  }, 20_000);
});
