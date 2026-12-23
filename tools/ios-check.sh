#!/bin/sh
# Checks every screen in 8 languages and lb/kg inside an iOS simulator (WebKit).
# Usage: sh tools/ios-check.sh <simulator UDID> <work dir> [<screen> <lang> <unit>]...
set -e
export DEVELOPER_DIR=${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}
cd "$(dirname "$0")/.."
UDID=$1; WORK=$2; shift 2
ID=app.rackpal.dev
mkdir -p "$WORK"
npm run bundle >/dev/null
npx cap sync ios >/dev/null
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -destination "id=$UDID" -derivedDataPath "$WORK/dd" build >"$WORK/sim-build.log" 2>&1
APP="$WORK/harness/App.app"
rm -rf "$WORK/harness"; mkdir -p "$WORK/harness"
cp -R "$WORK/dd/Build/Products/Debug-iphonesimulator/App.app" "$APP"
npx esbuild tools/ios-harness.js --bundle --format=iife --outfile="$APP/public/harness.js" --log-level=error
sed -i '' 's#<script src="app.js"></script>#<script src="app.js"></script><script src="shot.js"></script><script src="harness.js"></script>#' "$APP/public/index.html"

run() { # $1 = content of shot.js, $2 = text to wait for in the result
  echo "$1" > "$APP/public/shot.js"
  xcrun simctl uninstall "$UDID" $ID >/dev/null 2>&1 || true
  xcrun simctl install "$UDID" "$APP"
  DATA=$(xcrun simctl get_app_container "$UDID" $ID data)
  xcrun simctl launch "$UDID" $ID >/dev/null
  python3 -I -c '
import sys, time, pathlib
data, mark = sys.argv[1], sys.argv[2]
end = time.time() + 420
while time.time() < end:
    for p in pathlib.Path(data).rglob("ui-result.json"):
        if mark in p.read_text():
            print(p.read_text()); sys.exit(0)
    time.sleep(1)
sys.exit("no result from the app")
' "$DATA" "$2"
}

run "" '"done":true' > "$WORK/result.json"
python3 -I -c '
import json, sys
r = json.load(open(sys.argv[1]))
print("screens checked:", r["checked"], "width:", r["width"])
print("errors:", r["errors"][:10])
print("layout findings:", len(r["findings"]))
for msg, where in list(r["findings"].items())[:40]:
    print("-", msg.replace("\n", " "), "[%dx, e.g. %s]" % (len(where), where[0]))
' "$WORK/result.json"
while [ $# -ge 3 ]; do
  run "window.SHOT=['$1','$2','$3'];" '"ready":true' >/dev/null
  python3 -I -c 'import time; time.sleep(1)'
  xcrun simctl io "$UDID" screenshot "$WORK/ios-$1-$2.png" >/dev/null 2>&1
  shift 3
done
