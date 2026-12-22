#!/bin/sh
set -eu

LATEST_URL="https://desktop.dancerphil.com/music/latest.json"
APP_PATH="/Applications/Music.app"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

URL="$(curl -fsSL "$LATEST_URL" | plutil -extract platforms.darwin-aarch64.url raw -)"
echo "Downloading $URL ..."
curl -fL --progress-bar "$URL" -o "$TMP_DIR/Music.app.tar.gz"

tar -xzf "$TMP_DIR/Music.app.tar.gz" -C "$TMP_DIR"
rm -rf "$APP_PATH"
mv "$TMP_DIR/Music.app" "$APP_PATH"
xattr -cr "$APP_PATH"

echo "Installed to $APP_PATH"
