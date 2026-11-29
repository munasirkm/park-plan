const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error(
    'EXPO_PUBLIC_API_URL is not set. Copy apps/mobile/.env.example to apps/mobile/.env, then restart the bundler with `npx expo start -c`.',
  );
}

export const env = {
  apiUrl: apiUrl.replace(/\/+$/, ''),
};
