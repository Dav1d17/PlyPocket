![PlyPocket. 33 offline file tools for Windows.](cover.png)

<p align="center">
  <a href="https://github.com/Dav1d17/PlyPocket/releases/download/v1.3.0/PlyPocket-Setup-1.3.0.exe"><img src="installer.png" width="46%" alt="Download the Windows installer for PlyPocket 1.3.0"></a>
  &nbsp;
  <a href="https://github.com/Dav1d17/PlyPocket/releases/download/v1.3.0/PlyPocket-Portable-1.3.0.exe"><img src="portable.png" width="46%" alt="Download the portable EXE for PlyPocket 1.3.0"></a>
</p>

<p align="center">
  Windows 10 and 11 (x64) · Free for personal use · <a href="https://github.com/Dav1d17/PlyPocket/releases/tag/v1.3.0">What's new in 1.3.0</a> · <a href="https://github.com/Dav1d17/PlyPocket/releases/download/v1.3.0/SHA256SUMS.txt">Checksums</a>
</p>

Drop a file into PlyPocket and it shows you what you can do with it. A photo can become a smaller JPEG, a PDF page or a Windows icon. A video can become a GIF, an MP3 or a single frame you want to keep.

**Your files stay on your PC.** All 33 tools work offline. There's no account to set up.

## Start with a file

Say someone sends you a MOV file and you only need the sound. Drop it on **Home**, choose **Video to audio**, pick **MP3** and save the result. You can also choose **MOV** under **Browse by file type** to see the options before you open anything.

![PlyPocket in dark mode showing the nine tools available for a MOV file](formats.png)

Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to search by name or format. Click the star on a tool to keep it in **Favorites**.

## What can I do with my files?

**Photos and graphics**

Resize a folder of photos, crop a screenshot or add a watermark. Convert images to JPG, PNG, WebP, BMP, GIF or ICO. You can also rotate, flip, adjust colors, extract a palette and remove metadata.

**Video and audio**

Convert a video to MP4 or WebM, save a frame as an image or extract the soundtrack as MP3, WAV or OGG. Convert audio to MP3 or OGG, or trim a recording and save it as WAV.

**GIFs**

Make a loop from a video clip or a series of images. Drag the files in, put them in order and try **Ping-pong** to play the sequence forward and back. You can also save individual frames from an existing GIF.

**PDFs**

Turn photos into one PDF, combine documents, rotate pages or split a file. In **Extract pages**, enter `5, 1, 3-4` to put page 5 first. Export pages as images or save selectable text as a TXT file.

**Files and tables**

Create or unpack ZIP and GZIP files, rename a batch, find duplicates and calculate SHA-256 checksums. Convert tables between CSV, TSV and JSON, or make a dense JSON file easier to read.

<details>
<summary><strong>See the home screen</strong></summary>

![Five shortcuts on the Windows home screen, with the file picker and sidebar](windows.png)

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

## Installing and updating

Choose the **installer** to add PlyPocket to your Start menu. Choose the **portable EXE** to run it directly. Both editions are unsigned, so Windows may show an unknown publisher warning. You can compare the download with the [published checksums](https://github.com/Dav1d17/PlyPocket/releases/download/v1.3.0/SHA256SUMS.txt) using `Get-FileHash` in PowerShell.

PlyPocket checks GitHub for updates when it opens. **Update now** downloads the release. **Update later** asks again next time. **Skip this version** waits for a newer release. For the portable edition, save the new EXE, close the old copy and open the new one.

The tools themselves cannot connect to the internet. The updater runs separately. [How updates and privacy work](SECURITY.md)

<details>
<summary><strong>Languages and appearance</strong></summary>

Open **Settings** to change the language, choose a light or dark theme, follow your Windows theme or set the default image quality.

English · Español · Français · Português · Deutsch · Türkçe · Русский · Bahasa Indonesia · Tiếng Việt · Hausa · Naijá · 简体中文 · 日本語 · हिन्दी · বাংলা · मराठी · తెలుగు · עברית · العربية · العربية المصرية · اردو

Hebrew, Arabic, Egyptian Arabic and Urdu use a right-to-left layout. Release notes and license text appear in their original language.

</details>

## Project

[Report a bug](https://github.com/Dav1d17/PlyPocket/issues/new?template=bug.yml) · [Release history](CHANGELOG.md) · [Build from source](RELEASING.md) · [Report a security issue](SECURITY.md)

PlyPocket is free for personal, noncommercial use. The [license](LICENSE) explains which uses require permission. Your files and outputs belong to you. Third-party notices are in **Settings → License & credits**.
