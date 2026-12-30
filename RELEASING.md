# Building PlyPocket for macOS

On macOS with Node.js 24, npm and Apple command line tools, run these commands.

```sh
npm ci
npm run dist:mac
node --test updates.test.cjs
node test.js --desktop
node mac-updates.test.js
```

The last test uses the live GitHub release for the launch check and simulates a newer release for the download and Installer handoff. Run it when the local version is at least as new as the latest release.

Attach `PlyPocket-macOS-<version>-universal.pkg` and its `.sha256` file from `release/` to the same GitHub release as the Windows assets. Both updaters check the latest stable release. Verify the package digest against the GitHub asset metadata. Disclose the unsigned installer and lack of notarization in the release notes.

# Building PlyPocket for Windows

Push a branch named `release/vMAJOR.MINOR.PATCH` to run the Windows release build on GitHub Actions. The workflow tests the unpacked app, launches both packaged editions and uploads the EXEs, checksums and Windows screenshot as the `windows` artifact. It does not publish a release.

For a local build, use Windows x64 with Node.js 26, npm and Chrome. From the project directory, run the following commands in PowerShell.

```powershell
npm ci
npm test
npm run dist:win
node smoke.js
node test.js --desktop
```

If npm skips the Electron download, run `node node_modules/electron/install.js` after installing dependencies. The test suite exercises all 33 tools in Chrome and the packaged app, checks JPEG output in 21 languages and tests the updater. The smoke test uses separate profiles for the installer and portable modes.

The installer, portable executable and SHA256SUMS.txt are in `release/`. See the [license](LICENSE) before distributing any build.

## Publishing a release

The following steps are for the project owner and require GitHub CLI access to the repository.

1. Bump the numeric version in package.json and package-lock.json using `npm version patch --no-git-tag-version` or the appropriate increment. Update the download links in README.md, CHANGELOG.md and RELEASE.md. Use plain Markdown bullets starting with a hyphen for the highlights shown in the app.
2. Run the build and tests above. Check the generated cover, buttons and screenshots.
3. Check the portable app and installer in a disposable Windows environment. Commit the source and updated artwork. Push main.
4. Create a **draft** with the two Windows EXEs, macOS package and both checksum files in `release/`. Compare the digests shown by GitHub with the local hashes before publishing. Example in PowerShell

```powershell
$v = (Get-Content package.json -Raw | ConvertFrom-Json).version
gh release create "v$v" "release/PlyPocket-Setup-$v.exe" "release/PlyPocket-Portable-$v.exe" release/SHA256SUMS.txt "release/PlyPocket-macOS-$v-universal.pkg" "release/PlyPocket-macOS-$v-universal.pkg.sha256" --draft --target main --title "PlyPocket $v" --notes-file RELEASE.md
gh release view "v$v" --json assets
Get-Content release/SHA256SUMS.txt, "release/PlyPocket-macOS-$v-universal.pkg.sha256"
gh release edit "v$v" --draft=false --latest
```

The desktop app reads the public GitHub Releases latest endpoint. Only stable tags of the form vMAJOR.MINOR.PATCH and the exact filenames above are accepted. No update server or manifest is needed. Keep all three downloads on every stable release. Once public, never replace a binary in place. Publish a higher version for fixes.
