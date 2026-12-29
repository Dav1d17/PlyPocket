import { t } from "./i18n.js";
import { transcode, exportPDF, frames, table, gzip } from "./conversions.js";
import { videoGif, snapshot } from "./video.js";
import { PDFDocument, degrees } from "pdf-lib";
import { zipSync, unzipSync } from "fflate";
import gifenc from "gifenc";
const { GIFEncoder, quantize, applyPalette } = gifenc;
export const size = (n) =>
  n < 1024
    ? n + " B"
    : n < 1048576
      ? (n / 1024).toFixed(1) + " KB"
      : (n / 1048576).toFixed(2) + " MB";
const output = (data, name, type = "application/octet-stream") =>
  new File([data], name, { type });
const stem = (f) => f.name.replace(/\.[^.]+$/, "") || f.name;
function check(ok, message) {
  if (!ok) throw Error(message);
}
function canvas(w, h) {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  check(
    w * h <= 32000000 && Math.max(w, h) <= 16384,
    "Choose smaller dimensions (up to 32 MP and 16,384 px per side).",
  );
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}
function draw(ctx, img, fit = "Stretch", white = false) {
  const { width: w, height: h } = ctx.canvas;
  if (white) {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingQuality = "high";
  const r = (fit === "Cover" ? Math.max : Math.min)(
    w / img.width,
    h / img.height,
  );
  if (fit === "Stretch") ctx.drawImage(img, 0, 0, w, h);
  else
    ctx.drawImage(
      img,
      (w - img.width * r) / 2,
      (h - img.height * r) / 2,
      img.width * r,
      img.height * r,
    );
}
async function encode(ctx, format = "PNG", q = 90) {
  const { width: w, height: h } = ctx.canvas;
  if (format === "GIF") {
    const gif = GIFEncoder(),
      data = pixels(ctx),
      palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), w, h, { palette });
    gif.finish();
    return new Blob([gif.bytes()], { type: "image/gif" });
  }
  if (format === "ICO") {
    // One PNG-backed 256px icon. Zero width/height bytes represent 256.
    const png = await encode(ctx);
    const header = new DataView(new ArrayBuffer(22));
    header.setUint16(2, 1, true);
    header.setUint16(4, 1, true);
    header.setUint16(10, 1, true);
    header.setUint16(12, 32, true);
    header.setUint32(14, png.size, true);
    header.setUint32(18, 22, true);
    return new Blob([header, png], { type: "image/x-icon" });
  }
  if (format === "BMP") {
    const stride = (w * 3 + 3) & ~3;
    const data = new Uint8Array(54 + stride * h),
      view = new DataView(data.buffer);
    data.set([66, 77]);
    for (const [offset, value] of [
      [2, data.length],
      [10, 54],
      [14, 40],
      [18, w],
      [22, h],
      [34, stride * h],
    ])
      view.setUint32(offset, value, true);
    view.setUint16(26, 1, true);
    view.setUint16(28, 24, true);
    const rgba = pixels(ctx);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const src = (y * w + x) * 4,
          dst = 54 + (h - y - 1) * stride + x * 3;
        data[dst] = rgba[src + 2];
        data[dst + 1] = rgba[src + 1];
        data[dst + 2] = rgba[src];
      }
    return new Blob([data], { type: "image/bmp" });
  }
  const mime = "image/" + format.toLowerCase();
  const blob = await new Promise((r) => ctx.canvas.toBlob(r, mime, q / 100));
  check(blob?.type === mime, "This browser cannot encode " + format + ".");
  return blob;
}
async function picture(f) {
  try {
    if (/\.svg$/i.test(f) || f.type === "image/svg+xml") {
      const url = URL.createObjectURL(new Blob([f], { type: "image/svg+xml" }));
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const ctx = canvas(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, 0, 0, ctx.canvas.width, ctx.canvas.height);
        return await createImageBitmap(ctx.canvas);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return await createImageBitmap(f);
  } catch {
    throw Error("Choose a browser-readable image.");
  }
}
async function transform(name, f, [a, b, c, d, e]) {
  const img = await picture(f);
  try {
    const w = img.width,
      h = img.height;
    let ctx,
      format = "PNG";
    switch (name) {
      case "Convert image":
      case "Compress image": {
        format = a === "Auto" ? (f.type === "image/jpeg" ? "JPEG" : "WebP") : a;
        const r = +c ? Math.min(1, c / w) : 1;
        ctx = format === "ICO" ? canvas(256, 256) : canvas(w * r, h * r);
        draw(
          ctx,
          img,
          format === "ICO" ? "Contain" : "Stretch",
          ["JPEG", "BMP", "GIF"].includes(format),
        );
        break;
      }
      case "Resize image": {
        const ratio =
          a === "Width only"
            ? b / w
            : a === "Height only"
              ? c / h
              : a === "Percentage"
                ? d / 100
                : 0;
        ctx = ratio ? canvas(w * ratio, h * ratio) : canvas(b, c);
        draw(ctx, img, ratio ? "Stretch" : a);
        break;
      }
      case "Crop image": {
        let x = +b,
          y = +c,
          cw = +d,
          ch = +e;
        if (a !== "Custom pixels") {
          const [pw, ph] = a.split(":");
          cw = Math.min(w, (h * pw) / ph);
          ch = Math.min(h, (w * ph) / pw);
          x = (w - cw) / 2;
          y = (h - ch) / 2;
        }
        check(
          x + cw <= w + 0.001 && y + ch <= h + 0.001,
          "Crop exceeds the image bounds.",
        );
        ctx = canvas(cw, ch);
        ctx.drawImage(
          img,
          x,
          y,
          cw,
          ch,
          0,
          0,
          ctx.canvas.width,
          ctx.canvas.height,
        );
        break;
      }
      case "Rotate & flip":
        ctx = a % 180 ? canvas(h, w) : canvas(w, h);
        ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
        ctx.scale(b === "Horizontal" ? -1 : 1, b === "Vertical" ? -1 : 1);
        ctx.rotate((a * Math.PI) / 180);
        ctx.drawImage(img, -w / 2, -h / 2);
        break;
      case "Color palette": {
        const r = Math.min(1, 256 / Math.max(w, h));
        ctx = canvas(w * r, h * r);
        draw(ctx, img, "Stretch", true);
        const palette = quantize(pixels(ctx), +a);
        return output(
          palette
            .map(
              (rgb) =>
                "#" + rgb.map((n) => n.toString(16).padStart(2, "0")).join(""),
            )
            .join("\n"),
          "palette.txt",
          "text/plain",
        );
      }
      default:
        ctx = canvas(w, h);
        if (name === "Image filters") {
          check(
            "filter" in ctx,
            "Canvas filters are unavailable here. Try Chrome or Edge.",
          );
          ctx.filter =
            "brightness(" +
            a +
            "%) contrast(" +
            b +
            "%) saturate(" +
            c +
            "%)" +
            (d === "None" ? "" : " " + d.toLowerCase() + "(1)");
        }
        draw(ctx, img);
        if (name === "Watermark") {
          ctx.font =
            "bold " + Math.max(1, Math.round(w * 0.055)) + "px sans-serif";
          ctx.fillStyle = c;
          ctx.globalAlpha = d / 100;
          ctx.textBaseline = "middle";
          ctx.textAlign =
            b === "Center" ? "center" : b === "Top left" ? "left" : "right";
          const pos = b === "Center" ? 0.5 : b === "Top left" ? 0.08 : 0.92;
          ctx.fillText(a, w * pos, h * pos, w * 0.84);
        }
    }
    const blob = await encode(ctx, format, +b || 90);
    return output(
      blob,
      stem(f) + "-edited." + (format === "JPEG" ? "jpg" : format.toLowerCase()),
      blob.type,
    );
  } finally {
    img.close();
  }
}
function pixels(ctx) {
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
}
async function animate(files, [width, delay, mode, colors], cancel) {
  check(files.length >= 2, "Add at least two images.");
  if (mode === "Reverse") files.reverse();
  if (mode === "Ping-pong") files.push(...files.slice(1, -1).reverse());
  let ctx;
  const gif = GIFEncoder();
  for (const f of files) {
    check(!cancel(), "Canceled.");
    const img = await picture(f);
    try {
      ctx ??= canvas(+width, (width * img.height) / img.width);
      const { width: w, height: h } = ctx.canvas;
      check(
        w * h * files.length <= 64000000,
        "Reduce the width or frame count.",
      );
      draw(ctx, img, "Contain", true);
      const data = pixels(ctx),
        palette = quantize(data, +colors);
      gif.writeFrame(applyPalette(data, palette), w, h, {
        palette,
        delay: +delay,
        repeat: mode === "Once" ? -1 : 0,
      });
    } finally {
      img.close();
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  gif.finish();
  return output(gif.bytes(), "animation.gif", "image/gif");
}
async function docs(name, files, [option]) {
  const doc = await PDFDocument.create(),
    results = [];
  for (const f of files) {
    if (name === "Images to PDF") {
      const img = await picture(f);
      try {
        const ctx = canvas(img.width, img.height);
        draw(ctx, img, "Stretch", true);
        const pic = await doc.embedJpg(
          await (await encode(ctx, "JPEG", 94)).arrayBuffer(),
        );
        const [width, height] =
          option === "A4"
            ? [595, 842]
            : option === "Letter"
              ? [612, 792]
              : [pic.width, pic.height];
        const page = doc.addPage([width, height]),
          s = pic.scaleToFit(width, height);
        page.drawImage(pic, {
          ...s,
          x: (width - s.width) / 2,
          y: (height - s.height) / 2,
        });
      } finally {
        img.close();
      }
      continue;
    }
    const src = await PDFDocument.load(await f.arrayBuffer());
    let indices = src.getPageIndices();
    if (name === "Extract pages") {
      indices = [];
      for (const range of option.split(",")) {
        check(
          /^\s*\d+\s*(-\s*\d+)?\s*$/.test(range),
          "Use page numbers like 1, 3-5.",
        );
        const [from, to = from] = range.split("-").map(Number);
        check(
          from >= 1 && from <= to && to <= src.getPageCount(),
          "Check the range. This PDF has " + src.getPageCount() + " pages.",
        );
        check(indices.length + to - from + 1 <= 500, "Select up to 500 pages.");
        for (let i = from; i <= to; i++) indices.push(i - 1);
      }
    }
    if (name === "Split PDF") {
      check(indices.length <= 500, "Split up to 500 pages at once.");
      for (const i of indices) {
        const part = await PDFDocument.create();
        part.addPage((await part.copyPages(src, [i]))[0]);
        results.push(
          output(
            await part.save(),
            "page-" + (i + 1) + ".pdf",
            "application/pdf",
          ),
        );
      }
    } else if (name === "Rotate PDF") {
      for (const p of src.getPages())
        p.setRotation(degrees((p.getRotation().angle + Number(option)) % 360));
      results.push(
        output(await src.save(), stem(f) + "-rotated.pdf", "application/pdf"),
      );
    } else for (const p of await doc.copyPages(src, indices)) doc.addPage(p);
  }
  return results.length
    ? results
    : [output(await doc.save(), "document.pdf", "application/pdf")];
}
// Preserve numeric tokens, key order and repeated keys. Parsing validates syntax only.
function formatJson(source, spaces) {
  JSON.parse(source);
  let depth = 0,
    previous = "",
    out = "";
  const newline = () => (spaces ? "\n" + " ".repeat(depth * spaces) : "");
  for (const [token] of source.matchAll(
    /"(?:\\.|[^"\\])*"|[^\s"{}\[\],:]+|[{}\[\],:]/g,
  )) {
    const end = token === "}" || token === "]";
    if (end) depth--;
    if (
      previous === "," ||
      (!end && (previous === "[" || previous === "{")) ||
      (end && previous !== "[" && previous !== "{")
    )
      out += newline();
    out += token;
    if (token === ":" && spaces) out += " ";
    if (token === "[" || token === "{") depth++;
    check(depth <= 512 && out.length <= 50000000, "Output limit exceeded.");
    previous = token;
  }
  return out;
}
function unique(files) {
  const seen = new Set();
  return files.map((f) => {
    const base =
      f.name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").replace(/^\.+$/, "file") ||
      "file";
    let name = base,
      i = 1;
    while (seen.has(name.toLowerCase()))
      name =
        stem({ name: base }) +
        "-" +
        ++i +
        base.slice(stem({ name: base }).length);
    seen.add(name.toLowerCase());
    return name === f.name ? f : output(f, name, f.type);
  });
}
async function zip(files, level = 6) {
  const data = Object.create(null);
  for (const f of unique(files))
    data[f.name] = new Uint8Array(await f.arrayBuffer());
  return output(zipSync(data, { level }), "files.zip", "application/zip");
}
async function wave(f, [start, end]) {
  const ac = new AudioContext();
  try {
    const audio = await ac.decodeAudioData(await f.arrayBuffer());
    const rate = audio.sampleRate,
      n = Math.min(audio.numberOfChannels, 2),
      offset = Math.floor(start * rate),
      limit = +end
        ? Math.min(audio.length, Math.round(end * rate))
        : audio.length;
    check(limit > offset, "Choose an interval inside the recording.");
    const length = (limit - offset) * n * 2,
      buf = new ArrayBuffer(44 + length),
      v = new DataView(buf);
    function label(i, s) {
      Array.from(s).forEach((c, j) => v.setUint8(i + j, c.charCodeAt(0)));
    }
    label(0, "RIFF");
    label(8, "WAVEfmt ");
    label(36, "data");
    for (const [i, x] of [
      [4, length + 36],
      [16, 16],
      [24, rate],
      [28, rate * n * 2],
      [40, length],
    ])
      v.setUint32(i, x, true);
    for (const [i, x] of [
      [20, 1],
      [22, n],
      [32, 2 * n],
      [34, 16],
    ])
      v.setUint16(i, x, true);
    for (let ch = 0; ch < n; ch++) {
      const samples = audio.getChannelData(ch);
      for (let j = offset; j < limit; j++)
        v.setInt16(
          44 + 2 * ((j - offset) * n + ch),
          Math.max(-1, Math.min(1, samples[j])) * 32767,
          true,
        );
    }
    return output(buf, stem(f) + ".wav", "audio/wav");
  } finally {
    await ac.close();
  }
}
export async function processFiles(name, files, options, cancel) {
  const [a, b] = options;
  check(
    files.reduce((n, f) => n + f.size, 0) <= 200 * 1024 * 1024 &&
      files.length <= 500,
    "Choose up to 500 files totaling 200 MB.",
  );
  let results = [];
  const file = files[0];
  const base = stem(file);
  let total = 0;
  async function saveFrame(w, h, render) {
    const ctx = canvas(w, h);
    if (a === "JPEG") {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, w, h);
    }
    await render(ctx);
    const blob = await encode(ctx, a);
    check((total += blob.size) <= 209715200, "Output limit");
    const suffix = String(results.length + 1).padStart(3, "0");
    results.push(
      output(
        blob,
        base + "-" + suffix + "." + (a === "JPEG" ? "jpg" : a.toLowerCase()),
        blob.type,
      ),
    );
    ctx.canvas.width = 0;
  }
  if (name === "PDF to images" || name === "PDF to text") {
    const text = await exportPDF(
      file,
      name === "PDF to text",
      b,
      saveFrame,
      cancel,
    );
    if (text) return [output(text, base + ".txt", "text/plain")];
  } else if (name === "GIF frames") await frames(file, saveFrame, cancel);
  else if (name === "Video frame") await snapshot(file, b, saveFrame);
  else if (name.includes("PDF") || name === "Extract pages")
    results = await docs(name, files, options);
  else
    switch (name) {
      case "Convert audio":
      case "Convert video":
      case "Video to audio": {
        if (a === "WAV") return [await wave(file, [0, 0])];
        const blob = await transcode(file, a, cancel);
        return [
          output(blob, base + "-converted." + a.toLowerCase(), blob.type),
        ];
      }
      case "Convert table": {
        const data = await table(file, a);
        return [
          output(
            data,
            base + "-converted." + a.toLowerCase(),
            {
              CSV: "text/csv",
              TSV: "text/tab-separated-values",
              JSON: "application/json",
            }[a],
          ),
        ];
      }
      case "Create GZIP":
        return [
          output(
            await gzip(file, false, cancel),
            file.name + ".gz",
            "application/gzip",
          ),
        ];
      case "Extract GZIP":
        return [
          output(
            await gzip(file, true, cancel),
            file.name.replace(/\.tgz$/i, ".tar").replace(/\.gz$/i, "") ||
              "file",
          ),
        ];
      case "Video to GIF":
        return [await videoGif(files[0], options, cancel)];
      case "Audio to WAV":
        return [await wave(files[0], options)];
      case "GIF maker":
        return [await animate(files, options, cancel)];
      case "Create ZIP":
        return [await zip(files, { Standard: 6, Maximum: 9, Store: 0 }[a])];
      case "Extract ZIP": {
        let total = 0,
          count = 0;
        const paths = new Set();
        const entries = unzipSync(
          new Uint8Array(await files[0].arrayBuffer()),
          {
            filter: (e) => {
              check(
                (total += e.originalSize) <= 200 * 1024 * 1024 &&
                  ++count <= 500,
                "Archive exceeds 500 entries or 200 MB.",
              );
              if (e.name.endsWith("/")) return false;
              check(
                !paths.has(e.name) && e.name !== "__proto__",
                "Duplicate or unsupported ZIP path",
              );
              paths.add(e.name);
              return true;
            },
          },
        );
        results = Object.entries(entries).map(([n, data]) =>
          output(data, n.split(/[\\/]/).pop()),
        );
        check(results.length, "No files found.");
        break;
      }
      case "Rename files":
        results = files.map((f, i) =>
          output(
            f,
            a +
              "-" +
              String(+b + i).padStart(3, "0") +
              f.name.slice(stem(f).length),
          ),
        );
        break;
      case "Find duplicates":
      case "File checksum": {
        const map = new Map();
        for (const f of files) {
          const hash = Array.from(
            new Uint8Array(
              await crypto.subtle.digest("SHA-256", await f.arrayBuffer()),
            ),
            (x) => x.toString(16).padStart(2, "0"),
          ).join("");
          if (!map.has(hash)) map.set(hash, []);
          map.get(hash).push(f.name);
        }
        const text = Array.from(map)
          .filter(([, list]) => name === "File checksum" || list.length > 1)
          .map(([hash, list]) => hash + "\n" + list.join("\n"))
          .join("\n\n");
        return [output(text || t(154), "report.txt", "text/plain")];
      }
      case "Format JSON":
        for (const f of files)
          results.push(
            output(
              formatJson(await f.text(), parseInt(a) || 0),
              stem(f) + "-formatted.json",
              "application/json",
            ),
          );
        break;
      default:
        for (const f of files) {
          check(!cancel(), "Canceled.");
          try {
            results.push(await transform(name, f, options));
          } catch (e) {
            e.fileName = f.name;
            throw e;
          }
        }
    }
  results = unique(results);
  if (results.length > 1 && name !== "Extract ZIP")
    results.unshift(await zip(results));
  return results;
}
