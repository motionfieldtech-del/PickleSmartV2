const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, {
  input: "./global.css",
  // Opt-in only: forcing a generated file during Metro's initial crawl can
  // leave its SHA-1 unavailable on the first standalone bundle/export.
  forceWriteFileSystem: process.env.EXPO_NATIVEWIND_FORCE_FS === "1",
});
