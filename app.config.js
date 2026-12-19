const IS_DEV = process.env.APP_VARIANT === "development";

module.exports = ({ config }) => ({
  ...config,
  name: IS_DEV ? "Cartman Dev" : config.name,
  scheme: IS_DEV ? "cartman-dev" : config.scheme,
  ios: {
    ...config.ios,
    bundleIdentifier: IS_DEV
      ? "com.cartman.app.dev"
      : config.ios.bundleIdentifier,
  },
  android: {
    ...config.android,
    package: IS_DEV ? "com.cartman.app.dev" : config.android.package,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
  },
});
