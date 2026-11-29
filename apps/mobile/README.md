# Mobile app

Expo app for parking operators, for web and Android.

## Run

1. Start the API from the repo root: `npm run dev:api`.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` for your target:

   | Target             | `EXPO_PUBLIC_API_URL`               |
   | ------------------ | ----------------------------------- |
   | Web                | `http://localhost:7071/api`         |
   | Android emulator   | `http://10.0.2.2:7071/api`          |
   | Phone with Expo Go | `http://<computer LAN IP>:7071/api` |

3. Start the app from the repo root: `npm run dev:mobile`, then press `w` for web or `a` for Android.

`EXPO_PUBLIC_*` values are baked in when the bundler starts. After changing `.env`, restart it with a cleared cache: `npx expo start -c` from `apps/mobile`.
