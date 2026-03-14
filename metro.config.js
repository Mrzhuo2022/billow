const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

// Find the mobile app directory
const mobileAppPath = path.resolve(__dirname, 'apps/mobile');

const config = getDefaultConfig(mobileAppPath);

// Explicitly set project root to mobile app
config.projectRoot = mobileAppPath;
config.watchFolders = [mobileAppPath];

module.exports = config;
