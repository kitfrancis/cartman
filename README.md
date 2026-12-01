# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

## Clerk authentication and Convex

Clerk authenticates users and manages passwords. Convex stores the signed-in
user profile; passwords are never stored in Convex.

1. In the Clerk Dashboard, enable the Convex integration and copy the Clerk
   Frontend API URL.
2. Sign in to Convex and run `npx convex dev` to configure a cloud development
   deployment. Use a cloud deployment for testing with real devices; local
   deployments are only reachable from the development machine. Keep this
   terminal open while developing.

   ```bash
   npx convex dev
   ```

3. Set the Clerk issuer URL on that Convex deployment:

   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-clerk-frontend-api-url
   ```

4. Set `EXPO_PUBLIC_CONVEX_URL` in `.env` to the deployment's Convex URL. Use
   `.env.example` as a reference, then restart Expo. If the first `npx convex
   dev` run stopped because the issuer variable was missing, start it again
   after setting the variable.
5. Keep `npx convex dev` running while developing. It deploys the schema and
   functions and generates the typed API in `convex/_generated`.

For production, set `CLERK_JWT_ISSUER_DOMAIN` on the production deployment with
`npx convex env set --prod CLERK_JWT_ISSUER_DOMAIN https://your-production-clerk-frontend-api-url`,
deploy with `npx convex deploy`, and configure the production app's
`EXPO_PUBLIC_CONVEX_URL` to the production Convex URL.

The app shows an explicit configuration error until `EXPO_PUBLIC_CONVEX_URL` is
set. Authenticated users are upserted into the `users` table using their
verified Clerk identity.

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
