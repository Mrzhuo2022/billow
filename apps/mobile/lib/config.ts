import { NativeModules, Platform } from 'react-native';

function getDevServerHost(): string | undefined {
  const scriptURL = NativeModules.SourceCode?.scriptURL;
  if (!scriptURL) return undefined;

  try {
    return new URL(scriptURL).hostname;
  } catch {
    return undefined;
  }
}

function getDefaultApiUrl(): string {
  const devServerHost = getDevServerHost();
  if (devServerHost) {
    return `http://${devServerHost}:4000`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000';
  }

  return 'http://127.0.0.1:4000';
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim() || getDefaultApiUrl();
