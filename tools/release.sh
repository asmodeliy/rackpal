#!/bin/sh
# Builds a signed dist/Rackpal.apk. The first run makes a signing key in keystore/, which git ignores.
# Keep that folder: an installed copy only accepts updates signed with the same key.
set -eu
cd "$(dirname "$0")/.."
if [ ! -f keystore/rackpal.jks ]; then
  mkdir -p keystore
  (umask 077; openssl rand -hex 24 > keystore/pass.txt)
  keytool -genkeypair -keystore keystore/rackpal.jks -storepass:file keystore/pass.txt -keypass:file keystore/pass.txt \
    -alias rackpal -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Rackpal"
  chmod 600 keystore/rackpal.jks
fi
npm run bundle
npx cap sync android
(cd android && ./gradlew assembleRelease -q)
mkdir -p dist
cp android/app/build/outputs/apk/release/app-release.apk dist/Rackpal.apk
ls -lh dist/Rackpal.apk
