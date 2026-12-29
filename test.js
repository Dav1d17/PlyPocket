import { tools } from "./catalog.js";
import sharp from "sharp";
import { unzipSync } from "fflate";
import { createHash } from "node:crypto";
import path from "node:path";
import { chromium, _electron } from "playwright";
import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const packaged = process.argv.includes("--desktop");
const browser = packaged
  ? await _electron.launch({
      executablePath: path.resolve("release/win-unpacked/PlyPocket.exe"),
      args: ["--user-data-dir=" + path.resolve(".smoke", "desktop-tests")],
    })
  : await chromium.launch({ channel: "chrome", timeout: 12000 });
try {
  const page = packaged
    ? await browser.firstWindow()
    : await browser.newPage({
        offline: true,
        viewport: { width: 1440, height: 960 },
      });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  if (!packaged) {
    await page.goto(new URL("PlyPocket.html", import.meta.url).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "preview.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "mobile.png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.setViewportSize({ width: 1280, height: 900 });
  } else await page.waitForSelector(".card");
  const png = async (color) => ({
    name: "a.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      await page.evaluate((color) => {
        let c = document.createElement("canvas");
        c.width = 80;
        c.height = 60;
        let x = c.getContext("2d");
        x.fillStyle = color;
        x.fillRect(0, 0, 80, 60);
        return c.toDataURL().split(",")[1];
      }, color),
      "base64",
    ),
  });
  const red = await png("red"),
    blue = await png("blue");
  const doc = await PDFDocument.create();
  for (let i = 0; i < 5; i++) doc.addPage([100 + i, 200]);
  const pdf = {
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  };
  let archive;
  const wav = Buffer.alloc(16044);
  wav.write("RIFF");
  wav.write("WAVEfmt ", 8);
  wav.write("data", 36);
  for (const [i, n] of [
    [4, 16036],
    [16, 16],
    [20, 65537],
    [24, 8000],
    [28, 16000],
    [32, 1048578],
    [40, 16000],
  ])
    wav.writeUInt32LE(n, i);
  const cards = page.locator(".card");
  const video = {
    name: "clip.webm",
    mimeType: "video/webm",
    buffer: Buffer.from(
      await page.evaluate(async () => {
        const c = document.createElement("canvas");
        const stream = c.captureStream(10),
          rec = new MediaRecorder(stream, {
            mimeType: "video/webm;codecs=vp8",
          });
        const chunk = new Promise(
          (r) => (rec.ondataavailable = (e) => r(e.data)),
        );
        rec.start();
        for (let i = 0; i < 8; i++) {
          c.getContext("2d").fillRect(0, 0, i * 20, 100);
          await new Promise((r) => setTimeout(r, 100));
        }
        rec.stop();
        return Array.from(new Uint8Array(await (await chunk).arrayBuffer()));
      }),
    ),
  };
  assert.equal(await cards.count(), 5);
  for (let i = 0; i < 23; i++) {
    await page.locator("#search input").fill(tools[i][0]);
    const card = page.locator('[data-tool="' + i + '"]'),
      name = await card.locator("b").innerText();
    console.log(name);
    await card.click();
    let data =
      {
        "GIF maker": [red, blue],
        "Find duplicates": [red, red],
        "Images to PDF": [red, blue],
        "Merge PDFs": [pdf, pdf],
        "Split PDF": pdf,
        "Extract pages": pdf,
        "Rotate PDF": pdf,
        "Create ZIP": [red, blue],
        "Extract ZIP": archive,
        "Format JSON": {
          name: "example.json",
          mimeType: "application/json",
          buffer: Buffer.from(
            '{"x":1,"n":123456789012345678901234567,"x":2,"a":[{},true,"two words"]}',
          ),
        },
        "Audio to WAV": { name: "a.wav", mimeType: "audio/wav", buffer: wav },
      }[name] || red;
    if (name === "Video to GIF") data = video;
    await page.locator("#tool input[type=file]").setInputFiles(data);
    if (i === 6) await page.locator("form select").selectOption("Invert");
    if (i === 11) await page.locator("form input").fill("1, 3-5");
    await page.locator("form .primary").click();
    await page.locator("form .primary:enabled").waitFor();
    const link = page.locator(".save").first();
    assert(await link.count(), await page.locator("#result").innerText());
    const filePath = path.resolve(".smoke", "sample-" + i + ".bin");
    if (packaged)
      await browser.evaluate(({ session }, dest) => {
        globalThis.testDownload = new Promise((resolve) => {
          session.defaultSession.once("will-download", (_, item) => {
            const filename = item.getFilename();
            item.setSavePath(dest);
            item.once("done", (_, state) => resolve({ state, filename }));
          });
          setTimeout(() => resolve({ state: "timeout" }), 5000);
        });
      }, filePath);
    const event = packaged ? null : page.waitForEvent("download");
    await link.click();
    const native = packaged
      ? await browser.evaluate(() => globalThis.testDownload)
      : null;
    if (packaged) assert.equal(native.state, "completed");
    const download = packaged
        ? { path: () => filePath, suggestedFilename: () => native.filename }
        : await event,
      bytes = await readFile(await download.path());

    assert(bytes.length > 0);
    if ([0, 1, 2, 3, 4, 5, 6, 7, 19, 22].includes(i)) {
      const meta = await sharp(bytes).metadata();
      assert.equal(
        meta.format,
        [0, 1].includes(i) ? "webp" : [3, 19].includes(i) ? "gif" : "png",
      );
      if (i === 4) assert.deepEqual([meta.width, meta.height], [60, 60]);
      if (i === 5) assert.deepEqual([meta.width, meta.height], [60, 80]);
      if (i === 6)
        assert.deepEqual(
          [...(await sharp(bytes).removeAlpha().raw().toBuffer())].slice(0, 3),
          [0, 255, 255],
        );
      if (i === 7) assert((await sharp(bytes).stats()).channels[1].max > 0);
      if (i === 22) assert(!meta.exif);
      if (i === 19) assert(meta.pages >= 2);
      if (i === 3) {
        assert.equal(meta.pages, 2);
        assert.deepEqual(meta.delay, [200, 200]);
        for (const [page, channel] of [
          [0, 0],
          [1, 2],
        ]) {
          const data = await sharp(bytes, { page }).raw().toBuffer();
          assert(data[channel] > 230);
        }
      }
    }
    if (i === 10) {
      const pages = unzipSync(bytes);
      assert.equal(Object.keys(pages).length, 5);
      assert.equal(
        (await PDFDocument.load(pages["page-3.pdf"])).getPage(0).getWidth(),
        102,
      );
    }
    if (i === 11)
      assert.deepEqual(
        (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth()),
        [100, 102, 103, 104],
      );
    if (i === 12)
      assert(
        (await PDFDocument.load(bytes))
          .getPages()
          .every((p) => p.getRotation().angle === 90),
      );
    if (i === 13) {
      const zip = unzipSync(bytes);
      assert.deepEqual(Buffer.from(zip["a.png"]), red.buffer);
      assert.deepEqual(Buffer.from(zip["a-2.png"]), blue.buffer);
    }
    if (i === 14 || i === 15) assert.deepEqual(bytes, red.buffer);
    if (i === 15) assert.equal(download.suggestedFilename(), "photo-001.png");
    if (i === 16 || i === 17)
      assert(
        bytes
          .toString()
          .startsWith(createHash("sha256").update(red.buffer).digest("hex")),
      );
    if (i === 18) {
      assert.equal(JSON.parse(bytes).x, 2);
      assert(bytes.toString().includes("123456789012345678901234567"));
      assert.equal(JSON.parse(bytes).a[2], "two words");
    }
    if (i === 20) {
      assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
      assert.equal(bytes.readUInt32LE(40), bytes.length - 44);
      assert.equal(bytes.readUInt32LE(24) * 2, bytes.length - 44);
    }
    if (i === 21) assert.match(bytes.toString(), /^#ff0000/i);

    if (name === "GIF maker") {
      assert.equal(bytes.toString("ascii", 0, 3), "GIF");
      assert.equal(bytes.at(-1), 59);
    }
    if (name === "Create ZIP")
      archive = { name: "a.zip", mimeType: "application/zip", buffer: bytes };
    if (name === "Extract ZIP")
      assert.equal(await page.locator(".save").count(), 2);
    if (name === "Split PDF")
      assert.equal(await page.locator(".save").count(), 6);
    if (download.suggestedFilename().endsWith(".pdf"))
      assert.equal(
        (await PDFDocument.load(bytes)).getPageCount(),
        {
          "Images to PDF": 2,
          "Merge PDFs": 10,
          "Extract pages": 4,
          "Rotate PDF": 5,
        }[name],
      );
    if (name === "Resize image") assert.equal(bytes.readUInt32BE(16), 800);
    await page.locator("#close").click();
    if (await page.locator("#confirm").isVisible())
      await page.locator("#confirm .primary").click();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
