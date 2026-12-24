import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'bd.abhawabondhu.app',
  appName: 'আবহাওয়া বন্ধু',
  webDir: 'dist',
  android: {
    backgroundColor: '#1f2532'
  },
  server: {
    androidScheme: 'https'
  }
};

export default config;
