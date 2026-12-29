import { _electron as electron } from "playwright";
import assert from "node:assert/strict";
import path from "node:path";
for (const portable of [false, true]) {
  const env = { ...process.env };
  if (portable) env.PORTABLE_EXECUTABLE_FILE = "fixture.exe";
  const dev = process.argv.includes("--dev");
  const app = await electron.launch({
    executablePath: dev
      ? undefined
      : path.resolve("release/win-unpacked/PlyPocket.exe"),
    args: [
      ...(dev ? ["."] : []),
      "--user-data-dir=" +
        path.resolve(".smoke", portable ? "portable" : "installed"),
    ],
    env,
    timeout: 20000,
  });
  try {
    const page = await app.firstWindow();
    await page.waitForSelector("#updates", { timeout: 8000 });
    for (let i = 0; i < 70; i++) {
      if (
        ["available", "current", "error"].includes(
          await page.evaluate(
            async () => (await window.desktop.action("status")).status,
          ),
        )
      )
        break;
      await page.waitForTimeout(200);
    }
    const state = await page.evaluate(() => window.desktop.action("status"));
    console.log(state);
    assert.equal(state.portable, portable);
    assert.equal(state.status, "current");
    assert.equal(await page.locator(".card").count(), 5);
    await page.locator("#updates").click();
    await page.getByText("You’re up to date").waitFor({ timeout: 2000 });
    await page.locator("#dismiss").click();
    if (!portable) await page.screenshot({ path: "windows.png" });
    await page.locator(".card").first().click();
    await page
      .locator("#tool input[type=file]")
      .setInputFiles("build/icon.png");
    await page.locator("form .primary").click();
    await page.locator(".save").first().waitFor({ timeout: 4000 });
    await page.locator("#close").click();
    await page.locator("#confirm .primary").click();
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].webContents.send("status", {
        version: "1.1.0",
        status: "available",
        next: "1.2.0",
        notes: ["First change", "Second change"],
      }),
    );
    await page.locator("dialog[open] li").first().waitFor({ timeout: 4000 });
    assert.equal(await page.locator("dialog[open] li").count(), 2);
  } finally {
    await app.close();
  }
}
