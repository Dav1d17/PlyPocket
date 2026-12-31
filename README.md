![PlyPocket. 33 offline file tools for Windows and macOS.](cover.png)

<p align="center">
  <a href="https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/PlyPocket-Setup-1.4.0.exe"><img src="installer.png" width="31%" alt="Download the Windows installer for PlyPocket 1.4.0"></a>
  &nbsp;
  <a href="https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/PlyPocket-Portable-1.4.0.exe"><img src="portable.png" width="31%" alt="Download the portable EXE for PlyPocket 1.4.0"></a>
  &nbsp;
  <a href="#macos"><img src="macos.png" width="31%" alt="Install PlyPocket 1.4.0 for macOS"></a>
</p>

<p align="center">
  Windows 10 and 11 (x64) · <a href="#macos">macOS 12+</a> · Free for personal use · <a href="https://github.com/Dav1d17/PlyPocket/releases/tag/v1.4.0">What's new in 1.4.0</a> · <a href="https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/SHA256SUMS.txt">Checksums</a>
</p>

Drop a file into PlyPocket and it shows you what you can do with it. A photo can become a smaller JPEG, a PDF page or a Windows icon. A video can become a GIF, an MP3 or a single frame you want to keep.

**Your files stay on your device.** All 33 tools work offline. There's no account to set up.

![PlyPocket Home with Quick start and shortcuts for PDF, media and file tools](preview.png)

Star a tool to bring it to the front of **Quick start**. Search for **PNG to JPG** or **video to WAV** to open a tool with the output format selected. Press **Ctrl K** on Windows or **⌘ K** on Mac to search.

## macOS

The macOS installer is unsigned and not notarized, so macOS Gatekeeper blocks `.pkg` files downloaded in a browser. **Install using Terminal** below to verify the download and install cleanly to `/Applications`.

1. **Quit PlyPocket** if it is already open.
2. **Open Terminal:** press **⌘ Space**, type `Terminal`, and press **Return**.
3. **Copy and paste this command**, then press **Return**:

```sh
(
  set -e
  dir=$(mktemp -d)
  trap 'rm -rf "$dir"' EXIT
  curl -fL "https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/PlyPocket-macOS-1.4.0-universal.pkg" -o "$dir/PlyPocket.pkg"
  curl -fL "https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/PlyPocket-macOS-1.4.0-universal.pkg.sha256" -o "$dir/PlyPocket.pkg.sha256"
  echo "$(awk '{print $1}' "$dir/PlyPocket.pkg.sha256")  $dir/PlyPocket.pkg" | shasum -a 256 -c -
  sudo installer -pkg "$dir/PlyPocket.pkg" -target /
)
```

4. When Terminal asks for `Password:`, type your Mac login password (nothing will appear as you type) and press **Return**.
5. When it finishes, open **PlyPocket** from **Applications** (or press **⌘ Space** and search `PlyPocket`).

This command downloads the universal installer (Apple silicon and Intel, macOS 12 or later) to a temporary folder, checks its SHA-256 checksum, installs it in `/Applications`, and deletes the temporary folder. A separate copy in your home Applications folder stays in place.

<details>
<summary><strong>Prefer to download the .pkg manually?</strong></summary>

**[Download the universal Mac installer](https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/PlyPocket-macOS-1.4.0-universal.pkg)** · [SHA-256 checksum](https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/PlyPocket-macOS-1.4.0-universal.pkg.sha256)

If macOS shows **"Apple could not verify…"** when you open it:

1. Click **Done** (not **Move to Trash**).
2. Open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to `PlyPocket-macOS-1.4.0-universal.pkg`.

Or, after checking the SHA-256 checksum, remove the quarantine flag in Terminal:

```sh
xattr -d com.apple.quarantine ~/Downloads/PlyPocket-macOS-1.4.0-universal.pkg
```

</details>

PlyPocket checks GitHub for updates at launch. You can also select **Check for updates** in Settings. Choose **Update now** to download and verify the new package, save your work, then choose **Close and install**. Follow the prompts in Apple’s Installer and reopen PlyPocket from Applications.

To build on macOS with Node.js 24, npm and Apple command line tools, run `npm ci` and `npm run dist:mac`. The installer and SHA-256 checksum are in `release/`. The app uses an ad hoc signature. The installer is unsigned and the package has no Apple notarization. Gatekeeper may block downloaded copies.

Run `node test.js --desktop` after packaging to exercise the local app. Press **⌘K** to search, **⌘W** to close the window and **⌘Q** to quit. Click the Dock icon to open a new window.

## Start with a file

Say someone sends you a MOV file and you only need the sound. Drop it on **Home**, choose **Video to audio**, pick **MP3** and save the result. You can also choose **MOV** under **Browse by file type** to see the options before you open anything.

![PlyPocket in dark mode showing the nine tools available for a MOV file](formats.png)

On a small screen, Quick start includes Merge PDFs, Video to audio and Create ZIP alongside image tools.

## What can I do with my files?

**Photos and graphics**

Resize a folder of photos, crop a screenshot or add a watermark. Convert images to JPG, PNG, WebP, BMP, GIF or ICO. You can also rotate, flip, adjust colors, extract a palette and remove metadata.

**Video and audio**

Convert a video to MP4 or WebM, save a frame as an image or extract the soundtrack as MP3, WAV or OGG. Convert audio to MP3 or OGG, or trim a recording and save it as WAV.

**GIFs**

Make a loop from a video clip or a series of images. Drag the files in, put them in order and try **Ping-pong** to play the sequence forward and back. You can also save individual frames from an existing GIF.

**PDFs**

Use the eye button beside a PDF to preview its pages before merging or extracting them. Turn photos into one PDF, combine documents, rotate pages or split a file. In **Extract pages**, enter `5, 1, 3-4` to put page 5 first. Export pages as images or save selectable text as a TXT file.

**Files and tables**

Create or unpack ZIP and GZIP files, rename a batch, find duplicates and calculate SHA-256 checksums. Convert tables between CSV, TSV and JSON, or make a dense JSON file easier to read.

<details>
<summary><strong>See Windows and small-screen layouts</strong></summary>

![Windows app with shortcuts and the file picker](windows.png)

<img src="mobile.png" width="390" alt="Quick start on a narrow screen">

</details>

<details>
<summary><strong>File limits and format support</strong></summary>

* Each job accepts up to 500 files totaling 200 MB. Processing uses memory, so split large jobs into smaller batches if needed.
* Images can be up to 32 megapixels and 16,384 pixels per side. Still image tools use the first frame. JPEG, BMP and GIF exports put transparent areas on a white background. ICO output is 256 × 256.
* Video support depends on the codecs in the file and on your computer. Conversion uses the main video and audio tracks. WAV export uses up to two channels. Video clips for GIFs can be up to 20 seconds. GIF creation allows 64 million pixels across all frames.
* PDF and GIF extraction support up to 500 pages or frames. Use unencrypted PDFs. Scanned pages need OCR before you can extract text. Some fonts and images may render differently. Keep originals with signatures, forms and links.
* Tables can be up to 10 MB. Use unique column names or a JSON array of flat objects. CSV and TSV exports add an apostrophe before potential spreadsheet formulas. The separate **Format JSON** tool preserves number literals and duplicate keys.
* ZIP extraction saves files without their folder structure and numbers duplicate names.

</details>

## Installing and updating on Windows

Choose the **installer** to add PlyPocket to your Start menu. Choose the **portable EXE** to run it directly. Both editions are unsigned, so Windows may show an unknown publisher warning. You can compare the download with the [published checksums](https://github.com/Dav1d17/PlyPocket/releases/download/v1.4.0/SHA256SUMS.txt) using `Get-FileHash` in PowerShell.

PlyPocket checks GitHub for updates when it opens. **Update now** downloads the release. **Update later** asks again next time. **Skip this version** waits for a newer release. For the portable edition, save the new EXE, close the old copy and open the new one.

The tools themselves cannot connect to the internet. The updater runs separately. [How updates and privacy work](SECURITY.md)

<details>
<summary><strong>Languages and appearance</strong></summary>

Open **Settings** to change the language, choose a light or dark theme, follow your system theme or set the default image quality.

English · Español · Français · Português · Deutsch · Türkçe · Русский · Bahasa Indonesia · Tiếng Việt · Hausa · Naijá · 简体中文 · 日本語 · हिन्दी · বাংলা · मराठी · తెలుగు · עברית · العربية · العربية المصرية · اردو

Hebrew, Arabic, Egyptian Arabic and Urdu use a right-to-left layout. Release notes and license text appear in their original language.

</details>

## Project

[Report a bug](https://github.com/Dav1d17/PlyPocket/issues/new?template=bug.yml) · [Release history](CHANGELOG.md) · [Build from source](RELEASING.md) · [Report a security issue](SECURITY.md)

PlyPocket is free for personal, noncommercial use. The [license](LICENSE) explains which uses require permission. Your files and outputs belong to you. Third-party notices are in **Settings → License & credits**.
