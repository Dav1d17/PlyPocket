# Publishing a Windows release

These instructions are for the project owner. Use a Windows x64 machine with Node.js 26, npm, Chrome and an authenticated GitHub CLI.

1. Bump the numeric version in package.json and package-lock.json using `npm version patch --no-git-tag-version` or the appropriate increment. Update the download links in README.md, CHANGELOG.md and RELEASE.md. Use plain Markdown bullets starting with a hyphen for the highlights shown in the app.
2. Run `npm ci`, `npm test`, `npm run dist:win` and `node smoke.js` and `node test.js --desktop`. If npm blocks the Electron postinstall, run `node node_modules/electron/install.js`. The smoke test uses isolated profiles with both edition flags and captures windows.png.
3. Check the portable app and installer in a disposable Windows environment. Commit the source and updated artwork. Push main.
4. Create a **draft** with the two EXEs and SHA256SUMS.txt from release/. Compare the digests shown by GitHub with the local hashes before publishing. Example for 1.2.0 in PowerShell

```powershell
$v = (Get-Content package.json -Raw | ConvertFrom-Json).version
gh release create "v$v" "release/PlyPocket-Setup-$v.exe" "release/PlyPocket-Portable-$v.exe" release/SHA256SUMS.txt --draft --target main --title "PlyPocket $v" --notes-file RELEASE.md
gh release view "v$v" --json assets
Get-Content release/SHA256SUMS.txt
gh release edit "v$v" --draft=false --latest
```

The desktop app reads the public GitHub Releases latest endpoint. Only stable tags of the form vMAJOR.MINOR.PATCH and the exact filenames above are accepted. No update server or manifest is needed. Keep both downloads on every stable release. Once public, never replace a binary in place. Publish a higher version for fixes.
