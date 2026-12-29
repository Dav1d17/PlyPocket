import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
} from "node:fs";
const str = (p) => read(p, "utf8");
const dictionaries = {};
for (const file of readdirSync("locales").filter((f) => f.endsWith(".txt"))) {
  const rows = str("locales/" + file)
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split("|"));
  if (
    rows.length !== 19 ||
    rows.some((row) => row.length !== 10 || row.some((s) => !s.trim()))
  )
    throw Error(file + " invalid");
  dictionaries[file.slice(0, -4)] = rows.flat();
}
if (Object.keys(dictionaries).length !== 21) throw Error("Missing locales");
write("locales/data.json", JSON.stringify(dictionaries));
const licenses =
  [
    "mediabunny",
    "@mediabunny/mp3-encoder",
    "papaparse",
    "pdfjs-dist",
    "lucide",
    "gifenc",
    "fflate",
    "pdf-lib",
    "@pdf-lib/standard-fonts",
    "@pdf-lib/upng",
    "pako",
    "tslib",
    "@fontsource/fraunces",
    "@fontsource-variable/dm-sans",
  ]
    .map((n) => {
      const p = "node_modules/" + n + "/";
      return (
        n + "\n" + str(p + readdirSync(p).find((f) => /^license/i.test(f)))
      );
    })
    .join("\n\n") +
  "\n\nMediabunny source: https://github.com/Vanilagy/mediabunny/tree/v1.66.8\n" +
  ["README.md", "licenses/lame/LICENSE", "licenses/lame/COPYING"]
    .map((file) => str("node_modules/@mediabunny/mp3-encoder/" + file))
    .join("\n");
const js = (
  await build({
    entryPoints: ["app.js"],
    bundle: true,
    plugins: [
      {
        name: "inline-pdf-worker",
        setup(builder) {
          builder.onLoad(
            { filter: /pdf\.worker\.min\.mjs$/ },
            async (args) => ({
              contents: (
                await build({
                  entryPoints: [args.path],
                  bundle: true,
                  write: false,
                  format: "iife",
                  minify: true,
                })
              ).outputFiles[0].text,
              loader: "text",
            }),
          );
        },
      },
    ],
    minify: true,
    write: false,
  })
).outputFiles[0].text;
const data = (p, m = "font/woff2") =>
  "data:" + m + ";base64," + read(p).toString("base64");
const css = str("style.css").replace(
  "DMFONT",
  data(
    "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  ),
);
write(
  "PlyPocket.html",
  str("template.html")
    .replace(
      "PlyPocket v1.0",
      "PlyPocket v" + JSON.parse(str("package.json")).version,
    )
    .replace("ICON", data("icon.svg", "image/svg+xml"))
    .replace("LOGO", str("icon.svg"))
    .replace("ART", str("hero.svg"))
    .replace("CSSHERE", css)
    .replace("NOTICES", () =>
      (str("LICENSE") + "\n\n" + licenses)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;"),
    )
    .replace("JSHERE", () => js.replace(/<\/script/gi, "<\\/script")),
);
