import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
await mkdir(".smoke", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 820, height: 620 },
    offline: true,
  });
  p.setDefaultTimeout(3000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(new URL("PlyPocket.html", import.meta.url).href);
  const $ = (s) => p.locator(s),
    click = (s) => $(s).click(),
    choose = async (code) => {
      await click("#settings");
      await $("#language").selectOption(code);
      await p.keyboard.press("Escape");
    };
  const shot = async (n) => {
    await p.waitForTimeout(200);
    await p.screenshot({ path: ".smoke/" + n + ".png" });
  };
  await shot("small");
  await click("#settings");
  const langs = await $("#language option").evaluateAll((nodes) =>
    nodes.map((o) => o.value),
  );
  assert.equal(langs.length, 21);
  await p.keyboard.press("Escape");
  const image = {
    name: "test.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 100, height: 60, channels: 4, background: "#ff000000" },
    })
      .png()
      .toBuffer(),
  };
  for (const code of langs) {
    await choose(code);
    assert.equal(await $("html").getAttribute("lang"), code);
    assert.equal(
      await $("html").getAttribute("dir"),
      ["ar", "ur", "arz", "he"].includes(code) ? "rtl" : "ltr",
    );
    assert.equal(await $(".card").count(), 5);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click('[data-tool="0"]');
    await $("#tool input[type=file]").setInputFiles(image);
    await click('input[value="JPEG"]');
    await click("form .primary");
    await $(".save").waitFor();
    if (["he", "ur", "zh", "fr", "te"].includes(code)) await shot(code);
    const event = p.waitForEvent("download");
    await click(".save");
    const file = await event,
      bytes = await readFile(await file.path());
    assert.equal((await sharp(bytes).metadata()).format, "jpeg");
    assert.equal((await sharp(bytes).raw().toBuffer())[0], 255);
    assert.equal((await sharp(bytes).raw().toBuffer())[1], 255);
    await click("#close");
    console.log(code, "JPEG passed");
  }
  await p.reload();
  assert.equal(await $("html").getAttribute("lang"), "tr");
  await choose("en");
  await click("#settings");
  await $("#theme").selectOption("dark");
  await $("#quality").selectOption("75");
  await p.keyboard.press("Escape");
  await p.reload();
  assert(await $("body").evaluate((n) => n.classList.contains("dark")));
  await shot("dark");
  await click('[data-group="3"]');
  await click('#filters button:has-text("Audio")');
  assert.equal(await $(".card").count(), 3);
  await click('[data-group="0"]');
  await $("#fileType").selectOption("MOV");
  assert.equal(await $(".card").count(), 9);
  assert.equal(await $('[data-tool="19"]').count(), 1);
  for (const [query, id] of [
    ["png to jpg", 0],
    ["combine pdf", 9],
    ["make smaller", 1],
    ["mov to mp3", 24],
    ["pdf to png", 27],
    ["resize photo", 2],
    ["pdf", 11],
  ]) {
    await $("#search input").fill(query);
    assert(await $('[data-tool="' + id + '"]').isVisible(), query);
  }
  for (const [query, id, format, input] of [
    ["PNG to JPG", 0, "JPEG", "png"],
    ["pdf to jpg", 27, "JPEG", "pdf"],
    ["MP4 → WAV", 24, "WAV", "mp4"],
    ["mov to webm", 23, "WebM", "mov"],
    ["png to webp", 0, "WebP", "png"],
    ["pdf to images", 27, "PNG", "pdf"],
    ["image to jpg", 0, "JPEG", "png"],
    ["photo to png", 0, "PNG", "jpg"],
    ["video to wav", 24, "WAV", "mp4"],
    ["video to mp4", 23, "MP4", "mov"],
    ["video to webm", 23, "WebM", "mp4"],
    ["audio to mp3", 25, "MP3", "wav"],
    ["csv -> tsv", 30, "TSV", "csv"],
  ]) {
    await $("#search input").fill(query);
    const first = $(".card").first();
    assert.equal(await first.getAttribute("data-tool"), String(id), query);
    await first.click();
    const selected = $("input[name=format]:checked");
    assert.equal(await selected.inputValue(), format, query);
    await $("#tool input[type=file]").setInputFiles(
      input === "png"
        ? image
        : {
            name: "source." + input,
            mimeType: "",
            buffer: Buffer.from("test"),
          },
    );
    assert.equal(await selected.inputValue(), format, query);
    await click('form button:has-text("Reset")');
    assert.equal(await selected.inputValue(), format, query);
    await click("#close");
  }
  await $("#search input").fill("pdf to png");
  assert.equal(await $(".card").count(), 1);
  await $("#search input").fill("png to pdf");
  assert(await $('[data-tool="8"]').isVisible());
  await $("#search input").fill("not-a-tool");
  await click('.empty button:has-text("Clear")');
  assert.equal(await $("#fileType").inputValue(), "MOV");
  await click('[data-group="1"]');
  await click('.empty button:has-text("Home")');
  assert.equal(await $("#collections [data-shortcut]").count(), 12);
  await click('[data-shortcut="9"]');
  const doc = await PDFDocument.create();
  doc.addPage([120, 180]);
  doc.addPage([180, 120]);
  const bytes = Buffer.from(await doc.save());
  const pdfs = ["a.pdf", "b.pdf"].map((name) => ({
    name,
    mimeType: "application/pdf",
    buffer: bytes,
  }));
  await $("#tool input[type=file]").setInputFiles(pdfs);
  await click('[aria-label="Preview · a.pdf"]');
  await $(".pdfPreview canvas").waitFor();
  await click('.pdfPreview [aria-label="Page 2"]');
  await $(".pdfPreview canvas").waitFor();
  assert(await $(".pdfPreview canvas").evaluate((c) => c.width > c.height));
  await p.keyboard.press("Escape");
  await click('[aria-label="Move down · a.pdf"]');
  assert.equal(await $(":focus").getAttribute("aria-label"), "Move up · a.pdf");
  await p.keyboard.press("Enter");
  assert.equal(await $("#list .row").count(), 2);
  await click("#close");
  await $("#choose").setInputFiles(pdfs);
  await click('[data-group="2"]');
  await click('.empty button:has-text("Compatible tools")');
  assert(await $('[data-tool="9"]').isVisible());
  await click("#queue button");
  await click('[data-tool="1"]');
  await $("#tool input[type=file]").setInputFiles(image);
  await click("form .primary");
  await $(".save").waitFor();
  await click('form button:has-text("Reset")');
  assert(await $(".save").isVisible());
  await $(".quality input").fill("65");
  await click('#confirm button:has-text("Cancel")');
  assert.equal(await $(".quality input").inputValue(), "75");
  assert(await $(".save").isVisible());
  await click("#close");
  await click("#confirm .primary");
  await $("#fileType").selectOption("JPG");
  assert.equal(await $(".card").count(), 16);
  await $("#choose").setInputFiles(image);
  assert.equal(await $(".card").count(), 16);
  await $("#search input").fill("watermark");
  assert.equal(await $(".card").count(), 1);
  await click('[data-group="2"]');
  await click('#filters button:has-text("Convert")');
  assert.equal(await $(".card").count(), 2);
  await click('[data-tool="0"]');
  assert.equal(await $("#list .row").count(), 1);
  assert.equal(await $(".quality input").inputValue(), "75");
  await click("#close");
  await click("#queue button");
  await click('[data-group="0"]');
  await click('[data-tool="0"] + button');
  await click('[data-group="1"]');
  assert.equal(await $(".card").count(), 1);
  await click('[data-group="4"]');
  await click('[data-tool="11"]');
  assert.equal(await $("form input").inputValue(), "1");
  await $("#tool input[type=file]").setInputFiles(image);
  assert.equal(await $("#list .row").count(), 0);
  assert.match(await $("#alert").textContent(), /Unsupported/);
  await click("#close");
  await click('[data-group="6"]');
  await click('[data-tool="3"]');
  await $("#tool input[type=file]").setInputFiles(image);
  assert(await $("form .primary").isDisabled());
  await click("#close");
  await click('[data-group="2"]');
  await click('[data-tool="1"]');
  await $("#tool input[type=file]").setInputFiles([image, image]);
  await click("form .primary");
  await $("#result img").waitFor();
  assert.equal(await $(".save").count(), 3);
  await click("#close");
  await click("#confirm .primary");

  await click('[data-group="0"]');
  await p.setViewportSize({ width: 1280, height: 800 });
  await shot("wide");
  assert.equal(
    await $(".card").evaluateAll(
      (cards) => new Set(cards.map((c) => c.offsetParent.offsetTop)).size,
    ),
    1,
  );
  await p.evaluate(() => {
    const dataTransfer = new DataTransfer();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 300, 150);
    gradient.addColorStop(0, "#654cff");
    gradient.addColorStop(1, "#ff9785");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 300, 150);
    const bytes = Uint8Array.from(
      atob(canvas.toDataURL("image/jpeg").split(",")[1]),
      (c) => c.charCodeAt(0),
    );
    dataTransfer.items.add(new File([bytes], "photo.JPG"));
    document
      .querySelector("#dropzone")
      .dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true }));
  });
  assert.equal(await $(".card").count(), 16);
  await click('[data-tool="0"]');
  await click('input[value="PNG"]');
  assert.equal(await $(".quality").isVisible(), false);
  await shot("conversion");
  await click('form button:has-text("Reset")');
  assert(await $('input[value="WebP"]').isChecked());
  assert(await $(".quality").isVisible());
  await click("#close");
  await click("#queue button");
  await p.setViewportSize({ width: 375, height: 750 });
  await shot("phone");
  assert.deepEqual(
    await $(".card").evaluateAll((cards) =>
      cards.map((c) => Number(c.dataset.tool)),
    ),
    [0, 9, 24, 1, 13],
  );
  for (const id of [9, 24, 13]) {
    assert.equal(await $('[data-shortcut="' + id + '"]').count(), 0);
  }
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1100, height: 760 });
  await p.addInitScript(() => {
    window.desktop = {
      listen(fn) {
        window.publish = fn;
      },
      async action(cmd) {
        if (cmd === "status")
          return {
            version: "1.2.0",
            next: "1.3.0",
            status: "available",
            notes: ["Example change"],
          };
        window.command = cmd;
      },
    };
  });
  await p.reload();
  await shot("update");
  await click('button:has-text("Update later")');
  await p.evaluate(async () =>
    window.publish(await window.desktop.action("status")),
  );
  assert.equal(await $("#updateDialog").isVisible(), false);
  await p.reload();
  await click('button:has-text("Skip this version")');
  await p.reload();
  await $("#updateTitle").waitFor({ state: "attached" });
  assert.equal(await $("#updateDialog").isVisible(), false);
  assert.equal(await $("#updates.notify").count(), 0);
  await p.evaluate(() =>
    window.publish({ status: "available", version: "1.2.0", next: "1.4.0" }),
  );
  await click('button:has-text("Update now")');
  assert.equal(await p.evaluate(() => window.command), "download");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
