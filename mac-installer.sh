#!/bin/bash
set -euo pipefail
version=$(node -p 'require("./package.json").version')
app=release/mac-universal/PlyPocket.app
out="release/PlyPocket-macOS-$version-universal.pkg"
codesign --verify --strict --deep "$app"
archs=$(lipo -archs "$app/Contents/MacOS/PlyPocket")
[[ " $archs " == *" arm64 "* && " $archs " == *" x86_64 "* ]]
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/root"
ditto "$app" "$work/root/PlyPocket.app"
# Always install in /Applications, even when another copy exists elsewhere.
cat > "$work/components.plist" <<'PLIST'
<plist version="1.0"><array><dict>
<key>RootRelativeBundlePath</key><string>PlyPocket.app</string>
<key>BundleIsRelocatable</key><false/>
<key>BundleIsVersionChecked</key><true/>
<key>BundleHasStrictIdentifier</key><true/>
<key>BundleOverwriteAction</key><string>upgrade</string>
</dict></array></plist>
PLIST
cat > "$work/requirements.plist" <<'PLIST'
<plist version="1.0"><dict>
<key>arch</key><array><string>arm64</string><string>x86_64</string></array>
<key>os</key><array><string>12.0</string></array>
</dict></plist>
PLIST
pkgbuild --root "$work/root" --install-location /Applications \
  --component-plist "$work/components.plist" --ownership recommended \
  --identifier com.dav1d17.plypocket --version "$version" "$work/PlyPocket.pkg"
productbuild --synthesize --product "$work/requirements.plist" \
  --package "$work/PlyPocket.pkg" "$work/Distribution"
productbuild --distribution "$work/Distribution" --package-path "$work" "$out"
shasum -a 256 "$out" > "$out.sha256"
