import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", timeout: 12000 });
try {
  const page = await browser.newPage({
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
  for (let i = 0; i < 5; i++) doc.addPage([100, 200]);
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
  assert.equal(await cards.count(), 23);
  for (let i = 0; i < 23; i++) {
    const card = cards.nth(i),
      name = await card.locator("b").innerText();
    console.log(name);
    await card.click();
    let data =
      {
        "GIF maker": [red, blue],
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
          buffer: Buffer.from('{"x":1}'),
        },
        "Audio to WAV": { name: "a.wav", mimeType: "audio/wav", buffer: wav },
      }[name] || red;
    if (name === "Video to GIF") data = video;
    await page.locator("input[type=file]").setInputFiles(data);
    await page.locator("form button").click();
    await page.locator("form button:enabled").waitFor();
    const link = page.locator(".save").first();
    assert(await link.count(), await page.locator("#result").innerText());
    const event = page.waitForEvent("download");
    await link.click();
    const download = await event,
      bytes = await readFile(await download.path());
    assert(bytes.length > 0);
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
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
