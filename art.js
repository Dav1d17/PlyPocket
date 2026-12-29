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
      hero = document.querySelector("section svg");
    document.body.className = "";
    document.body.replaceChildren(logo, hero);
    document.body.insertAdjacentHTML(
      "beforeend",
      '<h1>Your file<br><em>playground</em></h1><p>23 tools for images, GIFs, PDFs and more.<br>All on your computer.</p><div class="tags">WINDOWS 10 / 11 &nbsp; &nbsp; • &nbsp; &nbsp; x64 &nbsp; &nbsp; • &nbsp; &nbsp; WORKS OFFLINE</div>',
    );
  });
  await page.addStyleTag({
    content:
      "body{background:radial-gradient(#368e6420 1.4px,transparent 1.5px) 0 0/20px 20px,#d9f7e7;color:#112e24;padding:58px 82px}strong{font-size:38px;gap:13px}strong svg{width:58px}body>svg{position:absolute;right:26px;top:130px;width:630px;transform:rotate(-4deg)}h1{font-size:106px;line-height:.99;margin:52px 0 30px}p{font-size:28px;color:#365749;line-height:1.4}.tags{font-size:16px;font-weight:800;letter-spacing:2px;margin-top:45px;color:#087956}",
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "cover.png" });
} finally {
  await browser.close();
}
