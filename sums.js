import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const { version } = JSON.parse(readFileSync("package.json"));
const lines = ["Setup", "Portable"].map((kind) => {
  const name = "PlyPocket-" + kind + "-" + version + ".exe";
  return (
    createHash("sha256")
      .update(readFileSync("release/" + name))
      .digest("hex") +
    "  " +
    name
  );
});
writeFileSync("release/SHA256SUMS.txt", lines.join("\n") + "\n");
