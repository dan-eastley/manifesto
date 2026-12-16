# Mobile (reserved)

The native app is out of MVP scope. The web screens in `ui/screens` are built from React Native primitives (rendered on web through react-native-web and NativeWind). They never import `next/*` directly, because navigation goes through `ui/platform/nav.ts`.

To ship native later:
1. Create an Expo app here, with Expo Router and NativeWind.
2. Implement `ui/platform/nav.ts` with `expo-router` hooks, for example as a `nav.native.ts` platform file.
3. Mount each screen from an Expo Router route that mirrors `app/(app)/*`.
4. Point the tRPC client at the deployed `/api/trpc`, using Clerk Expo for tokens.
5. Add QR scanning on the Join step with `expo-camera`. Web shows "type the code" instead.
