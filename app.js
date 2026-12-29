import "./desktop-ui.js";
import {
  createElement,
  ArrowLeftRight,
  Minimize2,
  Scaling,
  Clapperboard,
  Crop,
  RotateCw,
  Blend,
  Stamp,
  Images,
  FilePlus2,
  Files,
  Split,
  FileOutput,
  Archive,
  FolderOpen,
  FilePenLine,
  Fingerprint,
  Braces,
  AudioLines,
  FileText,
  LayoutGrid,
  Image,
  File,
  Star,
  Search,
  ShieldCheck,
  Moon,
  Sun,
  X,
  Upload,
  ArrowUp,
  ArrowDown,
  Download,
  Film,
  Palette,
} from "lucide";
import { processFiles, size } from "./engine.js";
const $ = (s) => document.querySelector(s);
function icon(i, size = 19) {
  return createElement(i, {
    width: size,
    height: size,
    "stroke-width": 1.85,
    "aria-hidden": true,
  }).outerHTML;
}
const colors = [
  "#eae3ff #7550cf",
  "#d5f6e6 #08865f",
  "#dfedff #376ed4",
  "#ffe7d3 #db641e",
  "#ffe1ed #ce417b",
  "#fff1c8 #af7500",
];
const imgs = "image/png,image/jpeg,image/webp,image/avif,image/bmp,image/gif";
const format = "Format|WebP|JPEG|PNG",
  quality = "Quality (%)|85|1|100",
  width = "Width (px)|800|1|8192",
  height = "Height (px)|600|1|8192",
  fit = "Fit|Contain|Cover|Stretch",
  pdf = "application/pdf";
const tabs = {
  "All tools": LayoutGrid,
  Images: Image,
  "GIF & media": Film,
  PDF: FileText,
  Files: File,
  Favorites: Star,
};
const tools = [
  [
    "Convert image",
    ArrowLeftRight,
    0,
    "Switch between JPG, PNG, WebP, and more.",
    1,
    imgs,
    [format, quality],
  ],
  [
    "Compress image",
    Minimize2,
    1,
    "Reduce file size with adjustable quality.",
    1,
    imgs,
    ["Format|Auto|JPEG|WebP", quality, "Max width (px, 0 = original)|0|0|8192"],
  ],
  [
    "Resize image",
    Scaling,
    2,
    "Change dimensions by pixels or percentage.",
    1,
    imgs,
    [
      "Mode|Width only|Height only|Percentage|Contain|Cover|Stretch",
      width,
      height,
      "Scale (%)|50|1|500",
    ],
  ],
  [
    "GIF maker",
    Clapperboard,
    3,
    "Turn a series of images into an animated GIF.",
    2,
    imgs,
    [
      "Width (px)|480|1|1600",
      "Frame delay (ms)|200|20|60000",
      "Playback|Loop|Once|Ping-pong|Reverse",
      "Colors|256|128|64|32",
    ],
  ],
  [
    "Crop image",
    Crop,
    4,
    "Cut out a region or crop to a preset ratio.",
    1,
    imgs,
    [
      "Ratio|1:1|16:9|4:3|3:2|9:16|Custom pixels",
      "Left (px)|0|0|32000",
      "Top (px)|0|0|32000",
      width,
      height,
    ],
  ],
  [
    "Rotate & flip",
    RotateCw,
    5,
    "Rotate, mirror, or flip your images.",
    1,
    imgs,
    ["Rotate|90|180|270|0", "Flip|None|Horizontal|Vertical"],
  ],
  [
    "Image filters",
    Blend,
    0,
    "Adjust brightness, contrast, and color.",
    1,
    imgs,
    [
      "Brightness (%)|100|0|300",
      "Contrast (%)|100|0|300",
      "Saturation (%)|100|0|300",
      "Effect|None|Grayscale|Sepia|Invert",
    ],
  ],
  [
    "Watermark",
    Stamp,
    2,
    "Add custom text to your images.",
    1,
    imgs,
    [
      "Text|@PlyPocket",
      "Position|Bottom right|Center|Top left",
      "Color|White|Black",
      "Opacity (%)|80|1|100",
    ],
  ],
  [
    "Images to PDF",
    Images,
    3,
    "Combine images into a single document.",
    3,
    imgs,
    ["Page|Fit image|A4|Letter"],
  ],
  [
    "Merge PDFs",
    FilePlus2,
    4,
    "Join multiple PDFs in your chosen order.",
    3,
    pdf,
  ],
  [
    "Split PDF",
    Split,
    0,
    "Save each page as a separate PDF.",
    3,
    pdf,
    [],
    true,
  ],
  [
    "Extract pages",
    FileOutput,
    1,
    "Select and reorder PDF pages by number.",
    3,
    pdf,
    ["Pages|1, 3-5"],
    true,
  ],
  [
    "Rotate PDF",
    RotateCw,
    2,
    "Turn every page clockwise.",
    3,
    pdf,
    ["Rotate|90|180|270"],
  ],
  [
    "Create ZIP",
    Archive,
    5,
    "Pack files into a compressed archive.",
    4,
    "",
    ["Compression|Standard|Maximum|Store"],
  ],
  [
    "Extract ZIP",
    FolderOpen,
    3,
    "Unpack a ZIP and save individual files.",
    4,
    ".zip",
    [],
    true,
  ],
  [
    "Rename files",
    FilePenLine,
    0,
    "Batch rename with a numbered prefix.",
    4,
    "",
    ["Prefix|photo", "Start|1|0|999999"],
  ],
  ["Find duplicates", Files, 1, "Compare file contents using SHA-256.", 4],
  ["File checksum", Fingerprint, 2, "Calculate and save SHA-256 hashes.", 4],
  [
    "Format JSON",
    Braces,
    5,
    "Pretty-print or minify JSON files.",
    4,
    ".json,.txt",
    ["Style|2 spaces|4 spaces|Compact"],
  ],
  [
    "Video to GIF",
    Film,
    3,
    "Turn a short video clip into a looping GIF.",
    2,
    "video/*",
    [
      "Start (seconds)|0|0|86400",
      "Duration (seconds)|3|1|20",
      "Width (px)|400|1|1200",
      "Frames per second|10|1|24",
    ],
    true,
  ],
  [
    "Audio to WAV",
    AudioLines,
    4,
    "Trim and export browser-readable audio.",
    2,
    "audio/*",
    ["Start (seconds)|0|0|86400", "End (0 = full)|0|0|86400"],
    true,
  ],
  [
    "Color palette",
    Palette,
    1,
    "Extract dominant colors as hex values.",
    1,
    imgs,
    ["Colors|6|8|12|16"],
    true,
  ],
  [
    "Strip metadata",
    Image,
    3,
    "Rebuild still images as clean PNG files.",
    1,
    imgs,
  ],
];
let category = "All tools",
  favorites = [],
  current,
  files = [],
  urls = [],
  generation = 0;
function persist(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
try {
  favorites = JSON.parse(localStorage.favorites || "[]");
  document.body.classList.toggle("dark", localStorage.theme === "dark");
} catch {}
const theme = () =>
  ($("#theme").innerHTML = icon(
    document.body.classList.contains("dark") ? Sun : Moon,
    21,
  ));
theme();
$("#theme").onclick = () => {
  document.body.classList.toggle("dark");
  persist("theme", document.body.className);
  theme();
};
$("#privacy").innerHTML =
  icon(ShieldCheck, 20) + (window.desktop ? "Local processing" : "100% local");
$("#close").innerHTML = icon(X, 23);
$("#search").insertAdjacentHTML("afterbegin", icon(Search));
const search = $("#search input"),
  modal = $("dialog"),
  panel = $("#panel");
function tile([, i, c]) {
  const [t, f] = colors[c].split(" ");
  return (
    '<div class="tile" style="--t:' +
    t +
    ";--c:" +
    f +
    '">' +
    icon(i, 26) +
    "</div>"
  );
}
function render() {
  $("#tabs").replaceChildren();
  $("#grid").replaceChildren();
  for (const [name, i] of Object.entries(tabs)) {
    let b = document.createElement("button");
    b.innerHTML = icon(i, 17) + name;
    b.className = category === name ? "active" : "";
    b.setAttribute("aria-pressed", category === name);
    b.onclick = () => {
      category = name;
      search.value = "";
      render();
      $("#tabs .active").scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
    };
    $("#tabs").append(b);
  }
  for (const t of tools) {
    const [name, , , desc, group] = t,
      fav = favorites.includes(name);
    if (
      category !== "All tools" &&
      !(category === "Favorites" ? fav : Object.keys(tabs)[group] === category)
    )
      continue;
    if (
      !(name + " " + desc + " " + (t[5] || ""))
        .toLowerCase()
        .includes(search.value.trim().toLowerCase())
    )
      continue;
    let a = document.createElement("article");
    a.innerHTML =
      tileCard(t) +
      '<button class="star" aria-label="Favorite ' +
      name +
      '" aria-pressed="' +
      fav +
      '">' +
      icon(Star) +
      "</button>";
    a.firstChild.onclick = () => openTool(t);
    a.lastChild.onclick = () => {
      favorites = fav
        ? favorites.filter((x) => x !== name)
        : [...favorites, name];
      persist("favorites", JSON.stringify(favorites));
      render();
    };
    $("#grid").append(a);
  }
  if (!$("#grid").children.length)
    $("#grid").textContent =
      category === "Favorites" && !favorites.length
        ? "Star a tool to save it here."
        : "No matching tools.";
}
function tileCard(t) {
  return (
    '<button class="card">' +
    tile(t) +
    "<b>" +
    t[0] +
    "</b><span>" +
    t[3] +
    "</span></button>"
  );
}
search.oninput = render;
render();
document.onkeydown = (e) => {
  if (!modal.open && e.key === "/" && document.activeElement !== search) {
    e.preventDefault();
    search.focus();
  }
};
$("#privacy").onclick = () => {
  panel.innerHTML =
    icon(ShieldCheck, 36) +
    "<h2>On your device</h2><p>Files are processed in browser memory. No uploads, analytics, or remote libraries. Only favorites and theme preferences are saved by the app. Downloads stay wherever you save them.</p><p>Keep the HTML file to use the entire toolbox offline. The GitHub link opens an external site only when clicked.</p>";
  if (window.desktop)
    panel.querySelector("p:last-child").textContent =
      "The desktop app contacts GitHub on launch to check for updates. Downloads start only when you request them. All tools work offline.";
  modal.showModal();
};
$("#legal").onclick = () => {
  panel.innerHTML = "<h2>License & credits</h2><pre></pre>";
  $("pre").textContent = $("#terms").content.textContent;
  modal.showModal();
};
$("#close").onclick = () => modal.close();
function clear() {
  generation++;
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
}
function url(f) {
  const u = URL.createObjectURL(f);
  urls.push(u);
  return u;
}
modal.onclose = () => {
  clear();
  files = [];
  panel.replaceChildren();
};
function field(spec) {
  const [name, ...values] = spec.split("|");
  return (
    "<label>" +
    name +
    (values.length === 1
      ? '<input required maxlength="120" value="' + values[0] + '">'
      : (/^\d+$/.test(values[0]) &&
            values.length === 3 &&
            +values[1] < +values[0] &&
            +values[2] > +values[0]) ||
          (values[1] === "0" && values.length === 3)
        ? '<input type="number" required min="' +
          values[1] +
          '" max="' +
          values[2] +
          '" value="' +
          values[0] +
          '">'
        : "<select>" +
          values.map((x) => "<option>" + x + "</option>").join("") +
          "</select>") +
    "</label>"
  );
}
function openTool(t) {
  current = t;
  const [name, , , desc, , accept = "", options = [], single] = t;
  panel.innerHTML =
    tile(t) +
    "<h2>" +
    name +
    "</h2><p>" +
    desc +
    (accept === imgs ? " Uses still frames only." : "") +
    '</p><input hidden type="file" accept="' +
    accept +
    '" ' +
    (single ? "" : "multiple") +
    '><button class="drop">' +
    icon(Upload) +
    "Drop " +
    (single ? "a file" : "files") +
    ' or click to browse</button><div id="list"></div><form>' +
    options.map(field).join("") +
    "<button disabled>" +
    name +
    '</button></form><div role="status" id="result"></div>';
  const picker = $("[type=file]"),
    drop = $(".drop"),
    form = $("form");
  drop.onclick = () => picker.click();
  function add(list) {
    if (!list.length) return;
    files = single ? [list[0]] : [...files, ...list];
    refresh();
  }
  picker.onchange = () => {
    add(picker.files);
    picker.value = "";
  };
  drop.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add("over");
  };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.ondragleave();
    add(e.dataTransfer.files);
  };
  form.oninput = () => {
    refresh();
    const [mode, w, h, s] = form.elements;
    if (name === "Resize image") {
      const m = mode.value;
      w.parentElement.hidden = ["Height only", "Percentage"].includes(m);
      h.parentElement.hidden = ["Width only", "Percentage"].includes(m);
      s.parentElement.hidden = m !== "Percentage";
    }
    if (name === "Crop image")
      for (const l of form.querySelectorAll("label:not(:first-child)"))
        l.hidden = mode.value !== "Custom pixels";
    if (name === "Convert image") w.parentElement.hidden = mode.value === "PNG";
    for (const el of form.querySelectorAll("input"))
      el.disabled = el.parentElement.hidden;
  };
  form.oninput();
  form.onsubmit = async (e) => {
    e.preventDefault();
    refresh();
    const id = generation,
      result = $("#result"),
      submit = $("form button");
    submit.disabled = true;
    result.textContent = "Processing locally…";
    try {
      await new Promise((r) => setTimeout(r, 25));
      if (id !== generation) return;
      const output = await processFiles(
        name,
        [...files],
        Array.from(form.elements, (x) => x.value),
        () => generation !== id,
      );
      if (id !== generation) return;
      result.replaceChildren();
      if (name === "Compress image") {
        const before = files.reduce((n, f) => n + f.size, 0),
          after = output
            .filter((f) => f.type !== "application/zip")
            .reduce((n, f) => n + f.size, 0);
        result.textContent =
          size(before) +
          " → " +
          size(after) +
          " · " +
          (after === before
            ? "Same size"
            : Math.abs(100 - (after / before) * 100).toFixed(1) +
              "% " +
              (after > before ? "larger — try lower quality" : "smaller"));
      }
      for (const [index, f] of output.entries()) {
        const u = url(f);
        if (!index && /^image\/(gif|jpeg|png|webp)$/.test(f.type)) {
          const img = new ImageElement();
          img.src = u;
          result.append(img);
        }
        if (f.type === "audio/wav") {
          const a = document.createElement("audio");
          a.src = u;
          a.controls = true;
          result.append(a);
        }
        if (f.type === "text/plain") {
          const p = document.createElement("pre");
          p.textContent = await f.text();
          result.append(p);
        }
        const a = document.createElement("a");
        a.className = "row save";
        a.href = u;
        a.download = f.name;
        a.innerHTML = icon(Download);
        a.append(f.name + " · " + size(f.size));
        result.append(a);
      }
      result.scrollIntoView({ block: "nearest" });
    } catch (err) {
      if (id === generation)
        result.textContent = "Could not finish. " + err.message;
    } finally {
      if (id === generation) submit.disabled = false;
    }
  };
  modal.showModal();
}
const ImageElement = window.Image;
function refresh() {
  clear();
  $("#result").replaceChildren();
  $("#list").replaceChildren();
  $("form button").disabled = !files.length;
  files.forEach((f, i) => {
    let row = document.createElement("div");
    row.className = "row";
    if (current[5] === imgs) {
      let img = new ImageElement();
      img.src = url(f);
      img.onload = () =>
        (row.querySelector("small").textContent +=
          " · " + img.naturalWidth + "×" + img.naturalHeight);
      row.append(img);
    }
    let span = document.createElement("span");
    span.textContent = f.name;
    row.append(span);
    let small = document.createElement("small");
    small.textContent = size(f.size);
    row.append(small);
    for (const [label, ic, d] of [
      ["Move up", ArrowUp, -1],
      ["Move down", ArrowDown, 1],
      ["Remove", X, 0],
    ]) {
      if (!files[i + d]) continue;
      let b = document.createElement("button");
      b.innerHTML = icon(ic, 16);
      b.setAttribute("aria-label", label);
      b.onclick = () => {
        if (d) [files[i], files[i + d]] = [files[i + d], files[i]];
        else files.splice(i, 1);
        refresh();
      };
      row.append(b);
    }
    $("#list").append(row);
  });
}
