#!/usr/bin/env bash
# Smoke test: install the packed tarball (the artifact that would be
# published to npm) into a temporary Expo app and a temporary bare
# React Native CLI app, both on React Native 0.89, then type-check and
# bundle a component that imports getIp/CheckIp from the package.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# Keep the work dir inside the repo: /tmp is often a small tmpfs and
# two React Native installs do not fit in it.
WORK="$(mktemp -d "$ROOT/.smoke.XXXXXX")"

cleanup() {
  if [ "${SMOKE_KEEP:-}" = "1" ]; then
    echo "Smoke test files kept in $WORK"
  else
    rm -rf "$WORK"
  fi
}
trap cleanup EXIT

RN_VERSION="0.89.1"
REACT_VERSION="19.3.1"

echo "==> Packing library"
cd "$ROOT"
TARBALL_NAME="$(npm pack --pack-destination "$WORK" --silent | tail -n 1)"
TARBALL="$WORK/$TARBALL_NAME"
echo "Tarball: $TARBALL_NAME"
tar -tzf "$TARBALL" | sort

write_app_component() {
  cat > "$1/App.tsx" <<'TSX'
import * as React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getIp } from '@mobeuv/react-native-check-ip';
import type { CheckIp } from '@mobeuv/react-native-check-ip';

export default function App() {
  const [result, setResult] = React.useState<CheckIp | undefined>();

  React.useEffect(() => {
    void getIp().then(setResult);
  }, []);

  return (
    <View style={styles.container}>
      <Text>IP: {result?.ipv4}</Text>
      <Text>Origin: {result?.origin}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
TSX
}

assert_bundle_contains_lib() {
  local bundle="$1"
  if ! grep -q "checkip.amazonaws.com" "$bundle"; then
    echo "FAIL: $bundle does not contain the library code" >&2
    exit 1
  fi
  echo "OK: $bundle contains the library code"
}

# ---------------------------------------------------------------------------
# Bare React Native CLI app (no Expo)
# ---------------------------------------------------------------------------
echo "==> Bare React Native CLI smoke test"
BARE="$WORK/bare"
mkdir -p "$BARE"
write_app_component "$BARE"
cat > "$BARE/package.json" <<JSON
{
  "name": "smoke-bare",
  "version": "1.0.0",
  "private": true,
  "scripts": { "typecheck": "tsc --noEmit" },
  "dependencies": {
    "@mobeuv/react-native-check-ip": "file:$TARBALL",
    "react": "$REACT_VERSION",
    "react-native": "$RN_VERSION"
  },
  "devDependencies": {
    "@babel/core": "^7.29.21",
    "@react-native/babel-preset": "^$RN_VERSION",
    "@react-native-community/cli": "^21.1.2",
    "@react-native/community-cli-plugin": "^0.89.1",
    "@react-native/metro-config": "^$RN_VERSION",
    "@react-native/typescript-config": "^$RN_VERSION",
    "@types/jest": "^29.5.14",
    "@types/react": "^19.3.4",
    "typescript": "^6.0.3"
  }
}
JSON
cat > "$BARE/babel.config.js" <<'JS'
module.exports = {
  presets: ['module:@react-native/babel-preset'],
};
JS
cat > "$BARE/metro.config.js" <<'JS'
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

module.exports = mergeConfig(getDefaultConfig(__dirname), {});
JS
cat > "$BARE/index.js" <<'JS'
import { AppRegistry } from 'react-native';
import App from './App';

AppRegistry.registerComponent('smoke-bare', () => App);
JS
cat > "$BARE/tsconfig.json" <<'JSON'
{
  "extends": "@react-native/typescript-config",
  "include": ["App.tsx", "index.js"]
}
JSON
(
  cd "$BARE"
  npm install --no-audit --no-fund
  npm run typecheck
  for platform in android ios; do
    npx react-native bundle \
      --platform "$platform" \
      --dev false \
      --entry-file index.js \
      --bundle-output "bundle.$platform.js" \
      --assets-dest "assets-$platform"
    assert_bundle_contains_lib "bundle.$platform.js"
  done
)
echo "==> Bare React Native CLI smoke test passed"

# ---------------------------------------------------------------------------
# Expo app
# ---------------------------------------------------------------------------
echo "==> Expo smoke test"
EXPO_APP="$WORK/expo"
mkdir -p "$EXPO_APP/assets"
write_app_component "$EXPO_APP"
cp "$ROOT/example/assets/icon.png" "$EXPO_APP/assets/icon.png"
cat > "$EXPO_APP/package.json" <<JSON
{
  "name": "smoke-expo",
  "version": "1.0.0",
  "private": true,
  "main": "node_modules/expo/AppEntry.js",
  "scripts": { "typecheck": "tsc --noEmit" },
  "dependencies": {
    "@mobeuv/react-native-check-ip": "file:$TARBALL",
    "expo": "~59.0.7",
    "expo-status-bar": "~59.0.0",
    "react": "$REACT_VERSION",
    "react-native": "$RN_VERSION"
  },
  "devDependencies": {
    "@babel/core": "^7.29.21",
    "@types/react": "^19.3.4",
    "babel-preset-expo": "~59.0.6",
    "typescript": "^6.0.3"
  }
}
JSON
cat > "$EXPO_APP/app.json" <<'JSON'
{
  "expo": {
    "name": "smoke-expo",
    "slug": "smoke-expo",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "scheme": "smoke-expo",
    "ios": { "bundleIdentifier": "com.mobeuv.smokeexpo" },
    "android": { "package": "com.mobeuv.smokeexpo" }
  }
}
JSON
cat > "$EXPO_APP/babel.config.js" <<'JS'
module.exports = function (api) {
  api.cache(true);
  return { presets: ['babel-preset-expo'] };
};
JS
cat > "$EXPO_APP/metro.config.js" <<'JS'
const { getDefaultConfig } = require('@expo/metro-config');

module.exports = getDefaultConfig(__dirname);
JS
cat > "$EXPO_APP/tsconfig.json" <<'JSON'
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": { "strict": true },
  "include": ["App.tsx"]
}
JSON
(
  cd "$EXPO_APP"
  npm install --no-audit --no-fund
  npm run typecheck
  for platform in android ios; do
    npx expo export --platform "$platform" --output-dir "dist-$platform"
    bundle="$(find "dist-$platform" -name '*.js' -o -name '*.hbc' | head -n 1)"
    if [ -z "$bundle" ]; then
      echo "FAIL: expo export produced no bundle for $platform" >&2
      exit 1
    fi
    assert_bundle_contains_lib "$bundle"
  done
)
echo "==> Expo smoke test passed"

echo "All smoke tests passed."
