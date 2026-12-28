#!/bin/sh
# Builds the signed, importable shortcuts/Rokda-SMS.shortcut. macOS only.
# Signing goes through Apple, so the Mac must be online. The file holds no token or URL.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d "${TMPDIR:-/tmp}/rokda.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
plutil -lint rokda-sms.plist
plutil -convert binary1 -o "$tmp/unsigned.shortcut" rokda-sms.plist
shortcuts sign --mode anyone --input "$tmp/unsigned.shortcut" --output Rokda-SMS.shortcut
echo "Built shortcuts/Rokda-SMS.shortcut"
