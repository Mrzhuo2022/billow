const path = require('path');

const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

// Find react and react-native in the mobile app's node_modules
// to avoid using the root workspace's hoisted versions
const resolveReal = (moduleName) =>
  path.dirname(require.resolve(moduleName + '/package.json', { paths: [projectRoot] }));

const config = getDefaultConfig(__dirname);

// Add watch folders for monorepo — include workspace root so shared packages are visible
config.watchFolders = [workspaceRoot];

// Ensure metro uses the correct project root
config.projectRoot = projectRoot;

// Provide correct module paths for hoisted dependencies
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  react: resolveReal('react'),
  'react-native': resolveReal('react-native'),
};

// Make sure node_modules are resolved from the mobile app first
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

module.exports = config;
