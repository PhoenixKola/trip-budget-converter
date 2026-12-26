const { withAppBuildGradle } = require("expo/config-plugins");

// Expo's template uses proguard-android.txt, which contains -dontoptimize and so scores 0% for optimization on Google Play.
module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    const optimized = c.modResults.contents.replace(
      'getDefaultProguardFile("proguard-android.txt")',
      'getDefaultProguardFile("proguard-android-optimize.txt")'
    );
    if (!optimized.includes("proguard-android-optimize.txt")) {
      throw new Error("withR8Optimization: the ProGuard file line in app/build.gradle has changed");
    }
    c.modResults.contents = optimized;
    return c;
  });
