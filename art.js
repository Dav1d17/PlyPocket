import { chromium } from "playwright";
import sharp from "sharp";
import { readFileSync as read, mkdirSync } from "node:fs";
import { tools } from "./catalog.js";
mkdirSync("build", { recursive: true });
await sharp(read("icon.svg"), { density: 1200 })
  .resize(512, 512)
  .png()
  .toFile("build/icon.png");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 324 },
    offline: true,
  });
  await page.goto(new URL("PlyPocket.html", import.meta.url).href);
  await page.evaluate((count) => {
    const hero = document.querySelector("#art svg");
    const logo = document.querySelector("strong");
    document.body.className = "";
    document.body.replaceChildren(logo, hero);
    document.body.insertAdjacentHTML(
      "beforeend",
      "<p>" + count + " offline file tools for Windows and macOS</p>",
    );
  }, tools.length);
  await page.addStyleTag({
    content: `
    body{background:radial-gradient(#babffa 1.2px,transparent 1.4px) 0 0 / 22px 22px,#eef0ff;
      color:#171d3a;padding:72px 0 0 85px}
    strong{font-size:100px;letter-spacing:-5px;gap:28px;padding:0;height:112px}
    strong svg{width:105px;height:105px}
    body>svg{position:absolute;right:85px;top:1px;width:415px}
    p{color:#454779;font-size:39px;font-weight:540;letter-spacing:-1.2px;margin:18px 0 0 3px}
  `,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "cover.png" });

  const demo = await browser.newPage({
    viewport: { width: 1240, height: 862 },
    offline: true,
  });
  await demo.goto(new URL("PlyPocket.html", import.meta.url).href);
  await demo.locator("#settings").click();
  await demo.locator("#theme").selectOption("dark");
  await demo.keyboard.press("Escape");
  await demo.locator("#fileType").selectOption("MOV");
  await demo.evaluate(() => {
    document.activeElement.blur();
    return document.fonts.ready;
  });
  await demo.waitForTimeout(300);
  await demo.screenshot({ path: "formats.png" });
  const buttons = await browser.newPage({
    viewport: { width: 316, height: 84 },
    deviceScaleFactor: 2,
    offline: true,
  });
  await buttons.goto(new URL("PlyPocket.html", import.meta.url).href);
  await buttons.evaluate(() => document.body.replaceChildren());
  await buttons.addStyleTag({
    content: `
    html, body {background:transparent}
    div.download {display:flex;align-items:center;gap:14px;padding:0 18px;height:84px;
      border-radius:16px;box-sizing:border-box;background:#514ce6;color:#fff}
    div.portable{background:#eceeff;color:#3934af;border:2px solid #c8cafa}
    div.macos{background:#22263d}
    .download b {font-size:23px;letter-spacing:-.45px;display:block}
    .download span {font-size:16px;font-weight:510}
  `,
  });
  for (const kind of ["installer", "portable", "macos"]) {
    await buttons.evaluate((kind) => {
      const [label, subtitle] = {
        installer: ["Windows installer", "Windows 10 & 11 · x64"],
        portable: ["Windows portable", "Run without installing"],
        macos: ["macOS installer", "Apple silicon & Intel"],
      }[kind];
      document.body.innerHTML =
        '<div class="download ' +
        kind +
        '"><svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4v18m-8-8 8 8 8-8M4 24v6h28v-6"/></svg><span><b>' +
        label +
        "</b>" +
        subtitle +
        "</span></div>";
    }, kind);
    await buttons.evaluate(() => document.fonts.ready);
    await buttons.screenshot({ path: kind + ".png", omitBackground: true });
  }
} finally {
  await browser.close();
}
