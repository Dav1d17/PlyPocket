import {
  Input,
  ALL_FORMATS,
  BlobSource,
  Output,
  BufferTarget,
  Conversion,
  Mp4OutputFormat,
  WebMOutputFormat,
  Mp3OutputFormat,
  OggOutputFormat,
} from "mediabunny";
import { registerMp3Encoder } from "@mediabunny/mp3-encoder";
import { getDocument, PDFWorker } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs";
import Papa from "papaparse";
registerMp3Encoder();
const targets = {
  MP4: [Mp4OutputFormat, "video/mp4"],
  WebM: [WebMOutputFormat, "video/webm"],
  MP3: [Mp3OutputFormat, "audio/mpeg"],
  OGG: [OggOutputFormat, "audio/ogg"],
};
export async function transcode(file, format, cancel) {
  const [Container, type] = targets[format];
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  const target = new BufferTarget();
  const output = new Output({ target, format: new Container() });
  const audioOnly = type.startsWith("audio");
  try {
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    if (audioOnly ? !audio : !video) throw Error("Unsupported track type");
    const job = await Conversion.init({
      input,
      output,
      tracks: "primary",
      video: audioOnly ? { discard: true } : {},
      audio: audioOnly
        ? {
            codec: format === "MP3" ? "mp3" : "opus",
            bitrate: format === "MP3" ? 192000 : 128000,
            forceTranscode: true,
          }
        : {},
      showWarnings: false,
    });
    if (
      !job.isValid ||
      job.discardedTracks.some(
        ({ track }) => track === audio || (!audioOnly && track === video),
      )
    )
      throw Error("Unsupported codec format");
    let oversized = false;
    target.on("write", ({ end }) => {
      if (end > 209715200 && !oversized) {
        oversized = true;
        void job.cancel();
      }
    });
    job.onProgress = () => {
      if (cancel()) void job.cancel();
    };
    try {
      await job.execute();
    } catch (error) {
      if (oversized) throw Error("Output limit");
      throw error;
    }
    return new Blob([target.buffer], { type });
  } finally {
    input.dispose();
  }
}

export async function withPDF(file, use) {
  const data = await file.arrayBuffer();
  const url = URL.createObjectURL(
    new Blob([worker], { type: "text/javascript" }),
  );
  const port = new Worker(url);
  const pdfWorker = new PDFWorker({ port });
  const task = getDocument({
    worker: pdfWorker,
    data,
    useWasm: false,
    useWorkerFetch: false,
    maxImageSize: 32000000,
    isEvalSupported: false,
  });
  try {
    return await use(await task.promise);
  } finally {
    await task.destroy();
    pdfWorker.destroy();
    port.terminate();
    URL.revokeObjectURL(url);
  }
}

export async function exportPDF(file, textOnly, scale, save, cancel) {
  return withPDF(file, async (doc) => {
    if (doc.numPages > 500) throw Error("Page limit");
    const text = [];
    for (let i = 1; i <= doc.numPages; i++) {
      if (cancel()) throw Error("Canceled");
      const page = await doc.getPage(i);
      if (textOnly) {
        const content = await page.getTextContent();
        text.push(
          content.items
            .map((item) =>
              item.str === undefined
                ? ""
                : item.str + (item.hasEOL ? "\n" : ""),
            )
            .join(""),
        );
      } else {
        const viewport = page.getViewport({ scale: scale / 100 });
        await save(
          viewport.width,
          viewport.height,
          (ctx) => page.render({ canvasContext: ctx, viewport }).promise,
        );
      }
      page.cleanup();
    }
    if (textOnly) {
      const result = text.join("\n\n");
      if (!result.trim()) throw Error("No readable text");
      return result;
    }
  });
}

export async function frames(file, save, cancel) {
  const decoder = new ImageDecoder({
    type: "image/gif",
    data: await file.arrayBuffer(),
  });
  try {
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack.frameCount;
    if (count > 500) throw Error("Frame limit");
    for (let frameIndex = 0; frameIndex < count; frameIndex++) {
      if (cancel()) throw Error("Canceled");
      const { image } = await decoder.decode({ frameIndex });
      try {
        await save(image.displayWidth, image.displayHeight, (ctx) =>
          ctx.drawImage(image, 0, 0),
        );
      } finally {
        image.close();
      }
    }
  } finally {
    decoder.close();
  }
}

export async function table(file, format) {
  if (file.size > 10 * 1024 * 1024) throw Error("Table limit");
  const text = await file.text();
  const ext = file.name.split(".").pop().toUpperCase();
  const sep = { CSV: ",", TSV: "\t" };
  let rows;
  if (ext === "JSON") {
    const objects = JSON.parse(text, (_, value, context) => {
      if (typeof value === "number" && !Number.isSafeInteger(value))
        return context.source;
      return value;
    });
    if (
      !Array.isArray(objects) ||
      !objects.length ||
      objects.some(
        (o) =>
          !o ||
          Array.isArray(o) ||
          typeof o !== "object" ||
          Object.values(o).some((x) => x !== null && typeof x === "object"),
      )
    )
      throw Error("Expected flat JSON format");
    const columns = [...new Set(objects.flatMap(Object.keys))];
    if (!columns.length || columns.length * objects.length > 1000000)
      throw Error("Table limit");
    rows = [
      columns,
      ...objects.map((o) =>
        columns.map((k) => (Object.hasOwn(o, k) ? o[k] : "")),
      ),
    ];
  } else {
    const parsed = Papa.parse(text, {
      delimiter: sep[ext],
      skipEmptyLines: true,
    });
    if (parsed.errors.length || !parsed.data.length)
      throw Error("Invalid table format");
    rows = parsed.data;
  }
  if (format === "JSON") {
    const [keys, ...records] = rows;
    if (
      new Set(keys).size !== keys.length ||
      keys.some((k) => !k.trim()) ||
      records.some((r) => r.length !== keys.length)
    )
      throw Error("Invalid header format");
    return JSON.stringify(
      records.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i]]))),
      null,
      2,
    );
  }
  return Papa.unparse(rows, { delimiter: sep[format], escapeFormulae: true });
}

export async function gzip(file, extract, cancel) {
  const stream = extract
    ? new DecompressionStream("gzip")
    : new CompressionStream("gzip");
  const reader = file.stream().pipeThrough(stream).getReader();
  const parts = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (cancel() || length > 209715200) throw Error("GZIP limit");
      parts.push(value);
    }
    return new Blob(parts);
  } finally {
    await reader.cancel();
  }
}
