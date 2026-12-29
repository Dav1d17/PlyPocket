# PlyPocket

**23 local file tools in one offline HTML file.** Convert photos, make a GIF, split a PDF or pack a ZIP without sending your files anywhere.

[Download PlyPocket.html](https://github.com/Dav1d17/PlyPocket/releases/latest/download/PlyPocket.html) · [Release notes](https://github.com/Dav1d17/PlyPocket/releases/latest) · [Mobile preview](mobile.png)

![PlyPocket tool library](preview.png)

## Start in seconds

1. Download **PlyPocket.html** and open it in a recent desktop version of Chrome or Edge.
2. Pick a tool or press `/` to search. Drop files into the tool or use the file picker.
3. Adjust the settings and run the tool. Save the result using its download button. Most batch operations include a ZIP alongside the individual outputs.

Keep the HTML file to use it offline. No install, account, server, API key, or internet connection is required after download.

## Toolbox

| Category | Tools |
| --- | --- |
| Images | Convert to JPEG, PNG or WebP, compress with size comparison, resize, crop, rotate and flip, adjust colors, watermark, extract a palette, strip metadata |
| GIF & media | Animate stills with adjustable delay, palette and playback order, convert a video clip to GIF, trim audio to PCM WAV |
| PDF | Images to PDF, merge, split, extract and reorder pages, rotate |
| Files | Create and extract ZIPs, batch rename, find duplicate contents, generate SHA-256 checksums, format or minify JSON |

**Try a loop.** Open GIF maker, select three images, reorder them using the arrows, choose Ping-pong and set the delay to 150 ms. The first image sets the aspect ratio.

## Privacy and design

All scripts, icons, fonts, and codecs used by the app are bundled or provided by the browser. The content security policy blocks network connections. The GitHub button opens an external page on request. Only theme and starred tool preferences go into local storage. Closing a tool releases its preview URLs. Downloads and browser history remain under your control.

The design draws on [Squoosh](https://github.com/GoogleChromeLabs/squoosh) for local processing, [iLoveIMG](https://www.iloveimg.com/help/documentation) for batch operations, [Ezgif](https://ezgif.com/maker) for animation controls and [PDF24](https://tools.pdf24.org/en/) for page operations.

## Limits

- Inputs share a 200 MB / 500 file limit. Processing happens in memory. Large operations can temporarily freeze the tab or exhaust memory. Use smaller batches, especially on mobile.
- Still image tools use a single frame. Browser codec support varies. Most edits export PNG. JPEG and GIF flatten transparency onto white. Re-encoding can increase size. Canvas output is limited to 32 MP and 16,384 px per side.
- GIF jobs allow up to 64 million total frame pixels. Video clips are capped at 20 seconds. Audio exports use the first two channels at the browser audio context's sample rate.
- Use ordinary unencrypted PDFs. Rebuilding pages may lose forms, signatures, links or document-level features. Keep originals.
- ZIP extraction flattens folders and numbers duplicate names. Use trusted files. JSON formatting uses JavaScript number precision and collapses duplicate keys.

## Reproduce the build

With Node.js 26, npm and Chrome installed, run `npm ci` and `npm test`. This builds the standalone file, captures desktop and mobile previews, exercises downloads for all 23 tools in offline Chrome and checks for HTTP requests. Run `npm run build` for just the HTML.

## License

PlyPocket is **source-available for free personal, noncommercial use**. Modification, redistribution, and commercial use require permission, subject to the exceptions in the [license](LICENSE). GitHub's platform rights still apply. Third-party notices are embedded under License & credits. Your files and outputs are yours.
