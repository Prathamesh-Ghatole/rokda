#!/bin/sh
# Builds both signed Android apps into public/download, where /install links to them.
# Usage: ROKDA_APP_URL=https://your-site sh scripts/build-android.sh
# Needs JAVA_HOME, ANDROID_HOME and the four ROKDA_KEY* values listed in android/app/build.gradle.
set -eu
cd "$(dirname "$0")/.."
: "${ROKDA_APP_URL:?Set the website the apps should open}"
: "${ROKDA_KEYSTORE_PATH:?Set the signing key}"
npx cap sync android
./android/gradlew -p android testSmsDebugUnitTest assembleStandardRelease assembleSmsRelease
mkdir -p public/download
out=android/app/build/outputs/apk
cp "$out/standard/release/app-standard-release.apk" public/download/rokda.apk
cp "$out/sms/release/app-sms-release.apk" public/download/rokda-sms.apk
