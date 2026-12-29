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
  assert.equal(langs.length, 20);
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
      ["ar", "ur", "arz"].includes(code) ? "rtl" : "ltr",
    );
    assert.equal(await $(".card").count(), 5);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click('[data-tool="0"]');
    await $("#tool input[type=file]").setInputFiles(image);
    await $("form select").selectOption("JPEG");
    await click("form .primary");
    await $(".save").waitFor();
    if (["ur", "zh", "fr", "te"].includes(code)) await shot(code);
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
  await $("#choose").setInputFiles(image);
  assert.equal(await $(".card").count(), 5);
  await $("#search input").fill("watermark");
  assert.equal(await $(".card").count(), 1);
  await click('[data-group="2"]');
  await click('#filters button:has-text("Convert")');
  assert.equal(await $(".card").count(), 2);
  await click('[data-tool="0"]');
  assert.equal(await $("#list .row").count(), 1);
  assert.equal(await $("form input").inputValue(), "75");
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
  await click('[data-group="3"]');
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
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
