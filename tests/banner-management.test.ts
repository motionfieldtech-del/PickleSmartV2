import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { DEFAULT_BANNER_SETTINGS } from "../shared/banner";

const homeSource = readFileSync("app/(tabs)/index.tsx", "utf8");
const recommendationSource = readFileSync("app/recommendation.tsx", "utf8");
const adminSource = readFileSync("app/admin-banner.tsx", "utf8");
const routerSource = readFileSync("server/routers.ts", "utf8");
const layoutSource = readFileSync("app/_layout.tsx", "utf8");


describe("homepage recommendation banner extensions", () => {
  it("uses an in-app recommendation destination", () => {
    expect(homeSource).toContain("handleRecommendationNavigation");
    expect(homeSource).toContain("router.push(bannerSettings.recommendationPath as never)");
    expect(recommendationSource).toContain("PickleSmart 精選推薦");
  });

  it("renders the safe default banner in local-only MVP without remote access", () => {
    expect(homeSource).toContain("useState(true)");
    expect(homeSource).toContain("enabled: !isLocalOnly(), retry: false");
    expect(homeSource).toContain("setShowRecommendationBanner(false)");
    expect(homeSource).toContain("showRecommendationBanner && bannerSettings.isVisible");
    expect(homeSource).not.toContain("AsyncStorage.setItem");
  });

  it("keeps a safe default when the database is unavailable", () => {
    expect(DEFAULT_BANNER_SETTINGS.recommendationPath).toBe("/recommendation");
    expect(DEFAULT_BANNER_SETTINGS.imageUrl).toMatch(/^https:\/\//);
    expect(routerSource).toContain("DEFAULT_BANNER_SETTINGS");
  });
});

describe("admin banner management", () => {
  it("protects updates with the server-side admin procedure", () => {
    expect(routerSource).toContain("update: adminProcedure");
    expect(routerSource).toContain("z.string().url()");
    expect(routerSource).toContain("isVisible: z.boolean()");
    expect(adminSource).toContain("meQuery.data.role !== \"admin\"");
  });

  it("registers both routes in the root stack", () => {
    expect(layoutSource).toContain('<Stack.Screen name="recommendation" />');
    expect(layoutSource).toContain('<Stack.Screen name="admin-banner" />');
    expect(adminSource).toContain('testID="save-banner-settings-button"');
  });
});
