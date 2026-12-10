import type { ExpoConfig } from 'expo/config';

type EASConfig = { projectId?: string };

const createConfig = (): Omit<ExpoConfig, 'extra'> & { extra: { eas: EASConfig } & typeof extra } => {
  const projectId = '';

  const appId = 'com.example.dev';

  const extra = {
    eas: { projectId } as EASConfig,
  };

  return {
    name: 'Example Dev',
    slug: 'example-app',
    scheme: 'example-dev',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    updates: {
      url: `https://u.expo.dev/${projectId}`,
    },
    ios: {
      bundleIdentifier: appId,
      supportsTablet: false,
      buildNumber: '1',
      config: {
        usesNonExemptEncryption: false,
      },
    },
    android: {
      package: appId,
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#FFFFFF',
      },
    },
    plugins: [
      'expo-router',
      ['expo-splash-screen', { image: './assets/splash.png', resizeMode: 'contain', backgroundColor: '#ffffff' }],
    ],
    extra,
  };
};

export default createConfig;
