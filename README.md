![PlyPocket — File tools. All local.. 23 local tools for Windows](cover.png)

# PlyPocket for Windows

Crop a folder of photos, turn a video into a GIF or pull three pages from a PDF. **Your files stay on your computer.** Every tool works offline, with no account, ads or analytics.

[![Version](https://img.shields.io/github/v/release/Dav1d17/PlyPocket?color=514ce6&label=Windows)](https://github.com/Dav1d17/PlyPocket/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Dav1d17/PlyPocket/total?color=514ce6)](https://github.com/Dav1d17/PlyPocket/releases)
[![License](https://img.shields.io/badge/license-personal_use-6454ad)](LICENSE)

## Download

| Windows 10 or 11 · x64 | Which one should I choose? |
| --- | --- |
| **[Download installer](https://github.com/Dav1d17/PlyPocket/releases/download/v1.2.0/PlyPocket-Setup-1.2.0.exe)** | Recommended. Run setup, then launch PlyPocket from Start or your desktop. |
| **[Download portable EXE](https://github.com/Dav1d17/PlyPocket/releases/download/v1.2.0/PlyPocket-Portable-1.2.0.exe)** | Run directly without installing. Preferences can still be saved on this PC. |

Windows may show an unknown publisher warning because the builds are unsigned. Check the [SHA-256 hashes](https://github.com/Dav1d17/PlyPocket/releases/download/v1.2.0/SHA256SUMS.txt) against `Get-FileHash` in PowerShell.

[What's new](CHANGELOG.md) · [All releases](https://github.com/Dav1d17/PlyPocket/releases) · [Report a bug](https://github.com/Dav1d17/PlyPocket/issues/new/choose) · [Privacy and security](SECURITY.md)

![PlyPocket on Windows with tool search, category filters and favorites](windows.png)

## Get started

1. Start with one of five shortcuts, or drop files on Home for up to five compatible suggestions. Browse Images, Media, PDF or Files and filter by action. Press `Ctrl K` or `/` to search.
2. Drop your files into a tool and adjust the settings. Use the arrows to reorder images or PDF documents.
3. Run the tool and save the result. Most batch tools offer a ZIP alongside individual files.

## Settings and languages

Open **Settings** in the sidebar to change the language, select a light, dark or system theme, or set the default JPEG and WebP quality. The controls are translated into 20 languages, including right-to-left layouts for Arabic, Egyptian Arabic and Urdu. License text and GitHub release notes remain in their published language.

English · 简体中文 · हिन्दी · Español · العربية · Français · বাংলা · Português · Русский · Bahasa Indonesia · اردو · Deutsch · 日本語 · Naijá · العربية المصرية · मराठी · Tiếng Việt · తెలుగు · Hausa · Türkçe

## Updates

PlyPocket checks GitHub for a newer stable release on each launch and shows the highlights as a list. Choose **Download update**, save any work, then choose **Close and install**. The Windows wizard finishes the upgrade. You can dismiss the prompt and return to **Updates** later.

Portable users can save the new EXE from the app, close the current copy and open the new one. Users of the [original browser version](https://github.com/Dav1d17/PlyPocket/releases/tag/v1.0.0) need to download a Windows edition once.

## Toolbox

| Category | Tools |
| --- | --- |
| Images | Convert to JPEG, PNG or WebP, compress with size comparison, resize, crop, rotate and flip, adjust colors, watermark, extract a palette, strip metadata |
| GIF & media | Animate stills with adjustable delay, palette and playback order, convert a video clip to GIF, trim audio to PCM WAV |
| PDF | Images to PDF, merge, split, extract and reorder pages, rotate |
| Files | Create and extract ZIPs, batch rename, find duplicate contents, generate SHA-256 checksums, format or minify JSON |

**Try a loop.** Open GIF maker, select three images, reorder them using the arrows, choose Ping-pong and set the delay to 150 ms. The first image sets the aspect ratio.

## Privacy and design

The desktop app bundles its interface, fonts and file processing code. The file tools cannot make network requests. A separate desktop process checks GitHub for releases and downloads an update only when requested. The GitHub link in Settings opens the repository in your default browser. Settings and favorites use local storage.

The design draws on [Squoosh](https://github.com/GoogleChromeLabs/squoosh) for local processing, [iLoveIMG](https://www.iloveimg.com/help/documentation) for batch operations, [Ezgif](https://ezgif.com/maker) for animation controls and [PDF24](https://tools.pdf24.org/en/) for page operations.

## Limits

- Inputs share a 200 MB / 500 file limit. Processing happens in memory. Large operations can temporarily freeze the tab or exhaust memory. Use smaller batches, especially on mobile.
- Still image tools use a single frame. Browser codec support varies. Most edits export PNG. JPEG and GIF flatten transparency onto white. Re-encoding can increase size. Canvas output is limited to 32 MP and 16,384 px per side.
- GIF jobs allow up to 64 million total frame pixels. Video clips are capped at 20 seconds. Audio exports use the first two channels at the browser audio context's sample rate.
- Use ordinary unencrypted PDFs. Rebuilding pages may lose forms, signatures, links or document-level features. Keep originals.
- ZIP extraction flattens folders and numbers duplicate names. Use trusted files. JSON formatting preserves number literals and duplicate keys.

## Reproduce the build

On Windows x64 with Node.js 26, npm and Chrome installed, run the following commands.

```powershell
npm ci
npm test
npm run dist:win
node smoke.js
node test.js --desktop
```

The tests exercise 23 file exports in offline Chrome and Electron, check JPEG conversion in every language, check release selection and download verification, and launch the packaged Electron app with both edition flags. The EXEs and checksum file appear in `release/`. See [release instructions](RELEASING.md) for the update protocol.

## License

PlyPocket is **source-available for free personal, noncommercial use**. Modification, redistribution, and commercial use require permission, subject to the exceptions in the [license](LICENSE). GitHub's platform rights still apply. Third-party notices are embedded under License & credits. Your files and outputs are yours.
