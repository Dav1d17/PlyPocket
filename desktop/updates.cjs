const { createHash } = require("node:crypto");
const { pipeline } = require("node:stream/promises");
const fs = require("node:fs");
const repo = "Dav1d17/PlyPocket";
const endpoint = "https://api.github.com/repos/" + repo + "/releases/latest";
const headers = {
  "User-Agent": "PlyPocket Desktop",
  Accept: "application/vnd.github+json",
};
function selectRelease(data, current, portable, mac = false) {
  if (
    data.draft ||
    data.prerelease ||
    !/^v\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(data.tag_name)
  )
    return null;
  const version = data.tag_name.slice(1);
  const previous = current.split(".").map(Number);
  const difference = version
    .split(".")
    .map((n, i) => Number(n) - previous[i])
    .find((n) => n !== 0);
  if (!(difference > 0)) return null;
  const name = mac
    ? `PlyPocket-macOS-${version}-universal.pkg`
    : "PlyPocket-" + (portable ? "Portable" : "Setup") + "-" + version + ".exe";
  const asset = data.assets.find((a) => a.name === name);
  const url =
    "https://github.com/" +
    repo +
    "/releases/download/v" +
    version +
    "/" +
    name;
  if (
    !asset ||
    asset.browser_download_url !== url ||
    !/^sha256:[0-9a-f]{64}$/.test(asset.digest) ||
    !(asset.size > 0 && asset.size < 512 * 1024 * 1024)
  )
    throw Error("Release is incomplete");
  const notes = (data.body || "")
    .split(/\r?\n/)
    .filter((x) => /^\s*[-*•] /.test(x))
    .map((x) => x.trim().slice(2, 242).replaceAll("**", ""))
    .slice(0, 15);
  return { version, name, url, notes, size: asset.size, digest: asset.digest };
}
async function check(current, portable, mac = false) {
  const r = await fetch(endpoint, {
    headers,
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!r.ok) throw Error("GitHub unavailable");
  return selectRelease(await r.json(), current, portable, mac);
}
async function download(asset, file, progress) {
  const r = await fetch(asset.url, { signal: AbortSignal.timeout(600000) });
  if (!r.ok || !r.url.startsWith("https://")) throw Error("Download failed");
  const hash = createHash("sha256");
  let bytes = 0,
    last = -1;
  await pipeline(
    r.body,
    async function* (chunks) {
      for await (const chunk of chunks) {
        bytes += chunk.length;
        if (bytes > asset.size) throw Error("Unexpected size");
        hash.update(chunk);
        const percent = Math.floor((bytes * 100) / asset.size);
        if (percent !== last) progress((last = percent));
        yield chunk;
      }
    },
    fs.createWriteStream(file, { flags: "wx" }),
  );
  if (bytes !== asset.size || "sha256:" + hash.digest("hex") !== asset.digest)
    throw Error("Release integrity check failed");
}
module.exports = { selectRelease, check, download };
