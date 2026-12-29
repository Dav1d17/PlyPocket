import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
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
