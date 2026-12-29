import { chromium } from "playwright";
import sharp from "sharp";
import { readFileSync as read, mkdirSync } from "node:fs";
mkdirSync("build", { recursive: true });
await sharp(read("icon.svg"), { density: 1200 })
  .resize(512, 512)
  .png()
  .toFile("build/icon.png");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 640 },
  });
  await page.goto(new URL("PlyPocket.html", import.meta.url).href);
  await page.evaluate(() => {
    const logo = document.querySelector("strong"),
      hero = document.querySelector("#art svg");
    document.body.className = "";
    document.body.replaceChildren(logo, hero);
    document.body.insertAdjacentHTML(
      "beforeend",
      '<h1>File tools.<br><em>All local.</em></h1><p>23 tools for images, GIFs, PDFs and more.<br>Available in 20 languages.</p><div class="tags">WINDOWS 10 / 11 &nbsp; &nbsp; • &nbsp; &nbsp; x64 &nbsp; &nbsp; • &nbsp; &nbsp; WORKS OFFLINE</div>',
    );
  });
  await page.addStyleTag({
    content:
      "body{background:radial-gradient(#cccfff .9px,transparent 1px) 0 0/20px 20px,#f3f4ff;color:#171d3a;padding:42px 82px}strong{font-size:40px;gap:14px;padding:0}strong svg{width:54px}body>svg{position:absolute;right:20px;top:81px;width:610px}body h1{font-size:108px;line-height:1;letter-spacing:-6px!important;font-weight:800;margin:35px 0 28px}em{font-style:normal;color:#514ce6}p{font-size:28px;line-height:1.4}.tags{font-size:16px;font-weight:800;letter-spacing:2px;margin-top:45px;color:#514ce6}",
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "cover.png" });
} finally {
  await browser.close();
}
