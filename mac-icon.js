import { mkdir } from "node:fs/promises";
import sharp from "sharp";

await mkdir("build", { recursive: true });
await sharp("icon.svg", { density: 1200 })
  .resize(856, 856)
  .extend({ top: 84, bottom: 84, left: 84, right: 84, background: "#0000" })
  .png()
  .toFile("build/mac.png");
