const { selectRelease, download } = require("./desktop/updates.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");
const data = Buffer.from("test fixture");
const release = {
  tag_name: "v1.10.0",
  body: "## Highlights\n- First\n- Second",
  assets: ["Setup", "Portable"].map((kind) => {
    const name = "PlyPocket-" + kind + "-1.10.0.exe";
    return {
      name,
      browser_download_url:
        "https://github.com/Dav1d17/PlyPocket/releases/download/v1.10.0/" +
        name,
      digest: "sha256:" + createHash("sha256").update(data).digest("hex"),
      size: data.length,
    };
  }),
};
test("numeric comparison, bullet points and correct channel", () => {
  assert.equal(selectRelease(release, "1.10.0"), null);
  assert.equal(selectRelease(release, "2.0.0"), null);
  assert.equal(selectRelease({ ...release, prerelease: true }, "1.0.0"), null);
  assert.deepEqual(selectRelease(release, "1.9.0").notes, ["First", "Second"]);
  assert.match(selectRelease(release, "1.9.0", true).name, /Portable/);
  assert.match(selectRelease(release, "1.9.0", false).name, /Setup/);
});
test("reject substituted URL and missing digest", () => {
  for (const patch of [
    { digest: null },
    { browser_download_url: "https://example.com/setup.exe" },
  ])
    assert.throws(() =>
      selectRelease(
        { ...release, assets: [{ ...release.assets[0], ...patch }] },
        "1.0.0",
      ),
    );
});
test("download verifies content before use", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ply-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const asset = selectRelease(release, "1.9.0");
  t.mock.method(global, "fetch", async () => ({
    ok: true,
    url: asset.url,
    body: [data],
  }));
  await download(asset, path.join(dir, "good"), () => {});
  await assert.rejects(
    download(
      { ...asset, digest: "sha256:bad" },
      path.join(dir, "bad"),
      () => {},
    ),
  );
  await assert.rejects(
    download({ ...asset, size: 1 }, path.join(dir, "large"), () => {}),
  );
});
test("macOS requires the matching universal installer, never a Windows executable", () => {
  const name = "PlyPocket-macOS-1.10.0-universal.pkg";
  const pkg = {
    ...release.assets[0],
    name,
    browser_download_url:
      "https://github.com/Dav1d17/PlyPocket/releases/download/v1.10.0/" + name,
  };
  const both = { ...release, assets: [...release.assets, pkg] };
  assert.equal(selectRelease(both, "1.9.0", false, true).name, name);
  assert.equal(selectRelease(both, "1.10.0", false, true), null);
  assert.throws(() => selectRelease(release, "1.9.0", false, true));
  for (const patch of [
    { digest: null },
    { browser_download_url: release.assets[0].browser_download_url },
  ]) {
    assert.throws(() =>
      selectRelease(
        { ...release, assets: [{ ...pkg, ...patch }] },
        "1.9.0",
        false,
        true,
      ),
    );
  }
});
