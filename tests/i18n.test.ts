import { describe, expect, it } from "vitest";
import { translateActivityLoad } from "../lib/i18n";

describe("English Demo Mode i18n", () => {
  it("maps the required core terms to English", async () => {
    const source = await import("../lib/i18n");
    expect(source).toBeTruthy();
    expect((await import("fs")).readFileSync("lib/i18n.tsx", "utf8")).toContain('"今日活動": "Today\'s Activity"');
    expect((await import("fs")).readFileSync("lib/i18n.tsx", "utf8")).toContain('"輪轉排程": "Rotation Schedule"');
    expect((await import("fs")).readFileSync("lib/i18n.tsx", "utf8")).toContain('"智慧分組": "Smart Grouping"');
  });

  it("keeps RPE classification unchanged while localizing labels", () => {
    expect(translateActivityLoad("L1", "en-US")).toBe("Low Load");
    expect(translateActivityLoad("L2", "en-US")).toBe("Light Load");
    expect(translateActivityLoad("L3", "en-US")).toBe("Moderate Load");
    expect(translateActivityLoad("L4", "en-US")).toBe("High Load");
    expect(translateActivityLoad("L5", "en-US")).toBe("Very High Load");
    expect(translateActivityLoad("L3", "zh-TW")).toBe("中度負荷");
  });

  it("defines the persisted language storage key", async () => {
    const source = (await import("fs")).readFileSync("lib/i18n.tsx", "utf8");
    expect(source).toContain('picklesmart_language');
    expect(source).toContain('AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next)');
  });
});
