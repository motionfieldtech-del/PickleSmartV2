import Constants from "expo-constants";
/** The isolated MVP is staging by default. Unknown identity fails closed. */
export function isLocalOnly(): boolean {
  return Constants.expoConfig?.extra?.appVariant !== "production";
}
export function assertRemoteAllowed() {
  if (isLocalOnly()) throw new Error("Staging Local-only：API/OAuth/遠端資源已封鎖。");
}
