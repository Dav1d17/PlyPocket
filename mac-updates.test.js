import { _electron } from "playwright";
import assert from "node:assert/strict";
import path from "node:path";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
const profile = await mkdtemp(path.join(tmpdir(), "ply-mac-update-"));
const browser = await _electron.launch({
  executablePath:
    process.env.PLYPOCKET_TEST_BINARY ||
    path.resolve(
      "release/mac-universal/PlyPocket.app/Contents/MacOS/PlyPocket",
    ),
  args: ["--user-data-dir=" + profile],
});
try {
  const page = await browser.firstWindow();
  page.setDefaultTimeout(20000);
  await page.waitForSelector(".card");
  const status = () => page.evaluate(() => window.desktop.action("status"));
  for (
    let i = 0;
    i < 150 && ["idle", "checking"].includes((await status()).status);
    i++
  )
    await new Promise((resolve) => setTimeout(resolve, 100));
  console.log("Launch check", await status());
  assert.equal((await status()).status, "current");
  // Simulate a future GitHub release and capture the native installer handoff.
  await browser.evaluate(({ shell }) => {
    const name = "PlyPocket-macOS-99.0.0-universal.pkg";
    const url =
      "https://github.com/Dav1d17/PlyPocket/releases/download/v99.0.0/" + name;
    const data = Buffer.from("fixture");
    const digest =
      "sha256:" +
      process
        .getBuiltinModule("crypto")
        .createHash("sha256")
        .update(data)
        .digest("hex");
    globalThis.fetch = async (request) => {
      if (request === url) return { ok: true, url, body: [data] };
      if (
        request !==
        "https://api.github.com/repos/Dav1d17/PlyPocket/releases/latest"
      )
        throw Error("Unexpected request");
      return {
        ok: true,
        json: async () => ({
          tag_name: "v99.0.0",
          assets: [
            { name, browser_download_url: url, digest, size: data.length },
          ],
        }),
      };
    };
    shell.openPath = async (file) => {
      globalThis.handoff = [
        process.getBuiltinModule("path").basename(file),
        process.getBuiltinModule("fs").readFileSync(file, "utf8"),
      ];
      process.getBuiltinModule("fs").unlinkSync(file);
      process
        .getBuiltinModule("fs")
        .rmdirSync(process.getBuiltinModule("path").dirname(file));
      return "Test stopped before launching Installer";
    };
  });
  await page.click("#updates");
  await page.click("#updateDialog .primary");
  await page.getByRole("button", { name: "Update now", exact: true }).click();
  await page
    .getByRole("button", { name: "Close and install", exact: true })
    .click();
  await page.getByRole("button", { name: "Try again", exact: true }).waitFor();
  assert.equal((await status()).failed, "install");
  assert.deepEqual(await browser.evaluate(() => globalThis.handoff), [
    "PlyPocket-macOS-99.0.0-universal.pkg",
    "fixture",
  ]);
  console.log(
    "Verified update UI, package download, digest and Installer handoff",
  );
} finally {
  await browser.close();
  await rm(profile, { recursive: true, force: true });
}
