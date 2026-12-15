export const DEFAULT_BANNER_SETTINGS = {
  id: 1,
  imageUrl: "https://files.manuscdn.com/user_upload_by_module/session_file/310519663907579856/ucwidUzGZdyMucnj.png",
  title: "PickleSmart 精選推薦",
  recommendationPath: "/recommendation",
  isVisible: true,
} as const;

export type BannerSettingsPayload = {
  id: number;
  imageUrl: string;
  title: string;
  recommendationPath: string;
  isVisible: boolean;
};
