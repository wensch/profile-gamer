// O Expo já detecta monorepos (pnpm hoisted) automaticamente.
const { getDefaultConfig } = require("expo/metro-config");

module.exports = getDefaultConfig(__dirname);
