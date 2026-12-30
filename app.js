import {
  createElement,
  House,
  ArrowRight,
  Star,
  Image as Picture,
  Film,
  FileText,
  Folder,
  Search,
  Settings,
  LockKeyhole,
  Clapperboard,
  Upload,
  RefreshCw,
  X,
  ShieldCheck,
  Menu,
} from "lucide";
import { tools, imgs, conversions } from "./catalog.js";
import { t, language, names, read, save } from "./i18n.js";

const $ = (s) => document.querySelector(s);
const icon = (i, size = 20) =>
  createElement(i, {
    width: size,
    height: size,
    "stroke-width": 1.85,
    "aria-hidden": true,
  }).outerHTML;
function button(parent, label, html, click, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.setAttribute("aria-label", label);
  b.innerHTML = html;
  b.onclick = click;
  parent.append(b);
  return b;
}
const phone = matchMedia("(max-width: 620px)");
const mobileHome = [0, 9, 24, 1, 13];
const home = [0, 1, 2, 8, 3],
  types = [
    [0, House, home],
    [1, Star, []],
    [3, Picture, [0, 8, 1, 2, 4, 5, 6, 7, 21, 22]],
    [4, Film, [23, 24, 25, 26, 19, 20]],
    ["PDF", FileText, [8, 27, 28, 9, 10, 11, 12]],
    [5, Folder, [30, 13, 14, 31, 32, 15, 16, 17, 18]],
    [33, Clapperboard, [3, 19, 29]],
  ];
const actions = [
  21, 23, 22, 24, 22, 22, 22, 22, 21, 25, 28, 28, 22, 27, 27, 25, 26, 26, 22,
  21, 29, 26, 23, 21, 21, 21, 21, 21, 21, 21, 21, 27, 27,
];
const hints = [
  "JPG · PNG · WebP",
  "JPG · WebP",
  "px · %",
  "GIF",
  "1:1 · 4:3 · 16:9",
  "90° · 180° · 270°",
  () => t(110) + " · " + t(111),
  () => t(117) + " · " + t(125),
  "JPG · PNG · WebP → PDF",
  "PDF + PDF → PDF",
  "PDF → ZIP",
  "1, 3–5",
  "90° · 180° · 270°",
  "ZIP",
  "ZIP",
  "001 · 002 · 003",
  "SHA-256",
  "SHA-256",
  "JSON",
  "MP4 · MOV · WebM → GIF",
  "MP3 · WAV → WAV",
  "HEX",
  "PNG",
  ...conversions.map((tool) => tool[3]),
];
const keywords = [
  "jpeg jpg png webp avif bmp gif ico icon favicon jfif svg",
  "make smaller shrink reduce optimize jpeg jpg png webp",
  "dimensions scale pixels photo picture",
  "animation gif",
  "trim cut",
  "mirror",
  "color",
  "text logo",
  "jpg jpeg png",
  "join combine documents",
  "separate",
  "select pdf",
  "turn",
  "pack archive",
  "unzip unpack",
  "batch",
  "copies",
  "hash sha256",
  "prettify minify",
  "animation clip",
  "music trim",
  "hex colours",
  "exif privacy",
  "mov to mp4 webm mkv",
  "extract sound mp4 to mp3",
  "music wav to mp3",
  "snapshot screenshot thumbnail",
  "pdf to jpg",
  "txt",
  "split animation",
  "spreadsheet data",
  "compress",
  "decompress",
];
const fileType = $("#fileType");
fileType.add(new Option("", ""));
for (const [key, extensions] of [
  [3, "JPG JPEG PNG WEBP AVIF BMP GIF SVG ICO JFIF"],
  [4, "MOV MP4 WEBM M4V OGV MKV"],
  [29, "MP3 WAV OGG FLAC AAC M4A OPUS"],
  [5, "PDF ZIP JSON TXT CSV TSV GZ TGZ"],
]) {
  const group = document.createElement("optgroup");
  group.dataset.key = key;
  for (const ext of extensions.split(" ")) group.append(new Option(ext, ext));
  fileType.append(group);
}
fileType.onchange = () => render();
let group = 0,
  filter = 20,
  queue = [],
  favorites = [];
try {
  favorites = JSON.parse(read("favorites", "[]"));
  if (!Array.isArray(favorites)) favorites = [];
} catch {}
const search = $("#search input"),
  grid = $("#grid"),
  prefs = $("#preferences"),
  api = window.desktop;
const mac = navigator.platform.startsWith("Mac");
if (mac) $("#search kbd").textContent = "⌘ K";
const title = (i) => t(tools[i][0]);
import { artwork } from "./artwork.js";
const tile = (i) =>
  '<span class="tile c' +
  ([0, 1, 2, 3, 4, 5, 2, 3, 4, 4, 4, 4, 4, 5, 5, 1, 2, 0, 5, 3, 1, 2, 0][i] ??
    tools[i][2]) +
  '">' +
  artwork(tools[i][1]) +
  "</span>";
function accepts(i, f) {
  const a = tools[i][5],
    ext = f.name.toLowerCase().split(".").pop();
  if (!a) return true;
  if (a === imgs)
    return (
      /^(jpe?g|webp|png|gif|avif|bmp|svg|ico|jfif)$/.test(ext) ||
      (!!f.type && imgs.split(",").includes(f.type))
    );
  if (a.endsWith("/*"))
    return (
      f.type.startsWith(a.slice(0, -1)) ||
      (a === "video/*"
        ? /^(mp4|mov|webm|m4v|ogv|mkv)$/
        : /^(mp3|wav|ogg|flac|aac|m4a|opus)$/
      ).test(ext)
    );
  return a.startsWith(".")
    ? a.split(",").includes("." + ext)
    : ext === "pdf" || f.type === a;
}
const overLimit = (list) =>
  list.length > 500 ||
  Array.from(list).reduce((s, f) => s + f.size, 0) > 200 * 1024 * 1024;
function navigation() {
  $("#browse span").textContent = t(173);
  fileType.options[0].textContent = t(179);
  for (const opt of fileType.querySelectorAll("optgroup"))
    opt.label = t(+opt.dataset.key);
  $("#nav").replaceChildren();
  types.forEach(([key, ic], i) => {
    if (i === 2)
      $("#nav").insertAdjacentHTML("beforeend", "<small>" + t(2) + "</small>");
    const b = button(
      $("#nav"),
      t(key),
      icon(ic) + "<span>" + t(key) + "</span>",
      () => {
        group = i;
        fileType.value = "";
        filter = 20;
        scrollTo(0, 0);
        search.value = "";
        render();
        menu(false);
      },
    );
    b.dataset.group = i;
  });
  $("#settings").innerHTML = icon(Settings) + t(6);
  $("#privacy").innerHTML = icon(LockKeyhole, 16) + "<span>" + t(9) + "</span>";
  $("#privacy").setAttribute("aria-label", t(9));
  search.placeholder = t(8);
  search.setAttribute("aria-label", t(8));
  $("#dropzone h2").textContent = t(12);
  $("#dropzone p").textContent = t(13);
  $("#dropzone button").innerHTML = icon(Upload, 17) + t(14);
  $("#close").setAttribute("aria-label", t(66));
  $("#close").innerHTML = icon(X);
  $("#menu").setAttribute("aria-label", t(2));
  render();
}
const description = (i) =>
  i < 4 ? t(53 + i) : typeof hints[i] === "function" ? hints[i]() : hints[i];

function collections(visible) {
  const root = $("#collections");
  root.replaceChildren();
  for (const [category, shortcuts] of [
    [4, [9, 10, 27, 28]],
    [3, [23, 24, 19, 26]],
    [5, [13, 14, 15, 30]],
  ]) {
    const [key, , ids] = types[category];
    const column = document.createElement("div");
    const heading = document.createElement("h2");
    button(
      heading,
      t(key) + " · " + t(20) + " (" + ids.length + ")",
      t(key) + "<small>" + ids.length + "</small>" + icon(ArrowRight, 18),
      () => {
        const nav = $('#nav [data-group="' + category + '"]');
        nav.click();
        $("h1").focus();
      },
    );
    column.append(heading);
    const otherTools = [...new Set([...shortcuts, ...ids])].filter(
      (i) => !visible.includes(i),
    );
    for (const i of otherTools.slice(0, 4)) {
      const row = button(
        column,
        title(i),
        tile(i) + "<span>" + title(i) + "</span>",
        () => openTool(i),
      );
      row.dataset.shortcut = i;
    }
    root.append(column);
  }
}

function searchTools(q) {
  // Keep the direction of format queries, e.g. PDF to PNG vs PNG to PDF.
  const pair = q.match(/^([a-z0-9]+)\s*(?:\bto\b|→|->)\s*([a-z0-9]+)$/);
  const aliases = new Map([
    ["image", "png"],
    ["photo", "png"],
    ["picture", "png"],
    ["video", "mp4"],
    ["audio", "wav"],
    ["music", "wav"],
  ]);
  const ext = pair && (aliases.get(pair[1]) ?? pair[1]);
  if (
    ext &&
    [...fileType.options].some((opt) => opt.value === ext.toUpperCase())
  ) {
    const source = { name: "." + ext, type: "" };
    const target = pair[2] === "jpg" ? "JPEG" : pair[2].toUpperCase();
    const outputs = { 8: "PDF", 19: "GIF", 20: "WAV", 28: "TXT" };
    const matches = tools.flatMap((tool, i) => {
      if (!accepts(i, source)) return [];
      const formats = tool[6]?.find((spec) => spec.startsWith("Format|"));
      return outputs[i] === target ||
        formats?.toUpperCase().split("|").slice(1).includes(target)
        ? [i]
        : [];
    });
    if (matches.length) return { ids: matches, target };
  }
  const terms = q.replace(/→|->/g, " ").split(/\s+/).filter(Boolean);
  const words = terms.length > 1 ? terms.filter((w) => w !== "to") : terms;
  const ids = tools.flatMap(([name], i) => {
    const index = [
      name,
      title(i),
      keywords[i],
      t(actions[i]),
      description(i),
      typeof hints[i] === "string" ? hints[i] : "",
    ]
      .join(" ")
      .toLowerCase();
    return words.length && words.every((word) => index.includes(word))
      ? [i]
      : [];
  });
  const exact = (i) =>
    [title(i), tools[i][0]].some((name) => name.toLowerCase() === q);
  ids.sort((a, b) => Number(exact(b)) - Number(exact(a)));
  return { ids };
}

function render() {
  $("#warning").textContent = "";
  const q = search.value.trim().toLowerCase(),
    homeView = !q && !queue.length && group === 0;
  $("#nav")
    .querySelectorAll("button")
    .forEach((b, i) => b.setAttribute("aria-pressed", !q && group === i));
  const ext = q ? "" : fileType.value;
  $("#collections").hidden = !homeView || !!ext;
  $("#browse").hidden = !homeView;
  grid.classList.toggle("shortcuts", homeView && !ext);
  $("#dropzone").hidden = !homeView;
  $("#queue").hidden = !queue.length;
  $("#queue").replaceChildren();
  if (queue.length) {
    const summary = document.createElement("bdi");
    summary.textContent =
      queue[0].name + (queue.length > 1 ? " +" + (queue.length - 1) : "");
    $("#queue").append(summary);
    button($("#queue"), t(16), icon(X, 16) + t(16), () => {
      queue = [];
      render();
    });
  }
  $("h1").textContent = q
    ? t(19)
    : (queue.length || ext) && group === 0
      ? t(15)
      : homeView
        ? t(10)
        : t(types[group][0]);
  let ids = types[group][2];
  if (homeView && !ext) {
    const defaults = phone.matches ? mobileHome : home;
    const pinned = favorites
      .map((name) => tools.findIndex(([key]) => key === name))
      .filter((i) => i >= 0);
    ids = [...new Set([...pinned.reverse(), ...defaults])].slice(
      0,
      defaults.length,
    );
    collections(ids);
  }
  let target;
  if (q) ({ ids, target } = searchTools(q));
  else if ((queue.length || ext) && group === 0)
    ids = tools
      .map((_, i) => i)
      .sort((a, b) => Number(!!tools[b][5]) - Number(!!tools[a][5]));
  else if (group === 1)
    ids = tools.flatMap(([name], i) => (favorites.includes(name) ? [i] : []));
  if (queue.length) {
    ids = ids.filter(
      (i) =>
        queue.every((f) => accepts(i, f)) &&
        (!tools[i][7] || queue.length === 1),
    );
  } else if (ext) {
    ids = ids.filter((i) => accepts(i, { name: "." + ext, type: "" }));
  }
  const filters = $("#filters");
  filters.replaceChildren();
  if (!q && group > 1 && group !== 6 && ids.length) {
    const matches = (i, k) =>
      actions[i] === k ||
      (k === 29 && [24, 25].includes(i)) ||
      (k === 21 && i === 20);
    const available = new Set([20, ...ids.map((i) => actions[i])]);
    if (ids.some((i) => [24, 25].includes(i))) available.add(29);
    if (ids.includes(20)) available.add(21);
    for (const k of available) {
      const b = button(filters, t(k), t(k), () => {
        filter = k;
        render();
        $("#filters [aria-pressed=true]").focus();
      });
      b.setAttribute("aria-pressed", filter === k);
    }
    if (filter !== 20) ids = ids.filter((i) => matches(i, filter));
  }
  grid.replaceChildren();
  if (!ids.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    const noFavorites = group === 1 && !q && !favorites.length;
    const message = document.createElement("p");
    message.textContent = noFavorites
      ? t(18)
      : queue.length && !q
        ? t(11)
        : t(17);
    empty.append(message);
    const label = queue.length ? t(15) : t(0);
    button(empty, label, icon(queue.length ? Folder : House) + label, () => {
      $('#nav [data-group="0"]').click();
      $(".card")?.focus();
    });
    if (queue.length)
      button(empty, t(14), icon(Upload) + t(14), () => $("#choose").click());
    if (q)
      button(empty, t(16), icon(X) + t(16), () => {
        search.value = "";
        render();
        search.focus();
      });
    grid.append(empty);
  }
  for (const i of ids) {
    const name = tools[i][0],
      fav = favorites.includes(name);
    const a = document.createElement("article");
    const desc = description(i);
    const card = button(
      a,
      title(i),
      tile(i) +
        "<span><b>" +
        title(i) +
        '</b><small dir="auto">' +
        desc +
        "</small></span>",
      () => openTool(i, target),
      "card",
    );
    card.dataset.tool = i;
    const star = button(
      a,
      t(fav ? 163 : 162) + " · " + title(i),
      icon(Star, 18),
      () => {
        favorites = fav
          ? favorites.filter((x) => x !== name)
          : [...favorites, name];
        save("favorites", JSON.stringify(favorites));
        render();
        (
          $('#grid [data-tool="' + i + '"] + button') ||
          $(".star") ||
          $("#nav [aria-pressed=true]")
        )?.focus();
      },
      "star",
    );
    star.setAttribute("aria-pressed", fav);
    star.title = star.getAttribute("aria-label");
    grid.append(a);
  }
}
$("#search").insertAdjacentHTML("afterbegin", icon(Search, 18));
$("header").insertAdjacentHTML(
  "afterbegin",
  '<button id="menu">' + icon(Menu) + "</button>",
);
function menu(on) {
  document.body.classList.toggle("menu", on);
  $("#menu").setAttribute("aria-expanded", on);
}
menu(false);
$("#menu").onclick = () => menu(!document.body.classList.contains("menu"));
$("main").addEventListener(
  "click",
  (e) => {
    if (
      document.body.classList.contains("menu") &&
      !e.target.closest("#menu")
    ) {
      e.stopPropagation();
      e.preventDefault();
      menu(false);
    }
  },
  true,
);
search.oninput = () => {
  scrollTo(0, 0);
  render();
};
document.onkeydown = (e) => {
  if ($("dialog[open]")) return;
  if (e.key === "Escape") menu(false);
  if (
    (e.key === "/" && document.activeElement !== search) ||
    ((mac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === "k")
  ) {
    e.preventDefault();
    search.focus();
    search.select();
  }
};
function suggest(list) {
  if (!list.length) return;
  if (overLimit(list)) {
    $("#warning").textContent = t(157) + " · 500 / 200 MB";
    return;
  }
  fileType.value = "";
  queue = [...list];
  search.value = "";
  filter = 20;
  group = 0;
  render();
  $(".card")?.focus();
}
$("#dropzone").onclick = (e) => {
  if (e.target !== $("#choose")) $("#choose").click();
};
$("#choose").onchange = (e) => {
  suggest([...e.target.files]);
  e.target.value = "";
};
document.ondragover = (e) => {
  e.preventDefault();
  if (!$("dialog[open]")) $("#dropzone").classList.add("over");
};
document.ondragleave = (e) => {
  if (!e.relatedTarget) $("#dropzone").classList.remove("over");
};
document.ondrop = (e) => {
  e.preventDefault();
  $("#dropzone").classList.remove("over");
  if (!$("dialog[open]")) suggest([...e.dataTransfer.files]);
};
phone.addEventListener("change", () => {
  if (grid.classList.contains("shortcuts")) render();
});
const scheme = matchMedia("(prefers-color-scheme: dark)");
function theme() {
  const mode = read("theme", "light");
  document.body.classList.toggle(
    "dark",
    mode === "dark" || (mode === "system" && scheme.matches),
  );
}
scheme.onchange = theme;
theme();
function dismiss(d) {
  button(d, t(66), icon(X), () => d.close(), "dismiss");
}
function about(legal) {
  const d = $("#details");
  d.innerHTML = '<h2 id="info">' + t(legal ? 63 : 9) + "</h2>";
  if (legal) {
    const p = document.createElement("pre");
    p.textContent = $("#terms").content.textContent;
    p.dir = "ltr";
    d.append(p);
  } else
    d.insertAdjacentHTML(
      "beforeend",
      "<p>" + t(64) + "</p>" + (api ? "<p>" + t(65) + "</p>" : ""),
    );
  dismiss(d);
  d.showModal();
}
$("#privacy").onclick = () => about(false);
function setting(label, id, values, value, change) {
  const l = document.createElement("label");
  l.textContent = label;
  const s = document.createElement("select");
  s.id = id;
  for (const [k, v] of Object.entries(values)) s.add(new Option(v, k));
  s.value = value;
  s.onchange = () => {
    save(id, s.value);
    change?.(s.value);
  };
  l.append(s);
  prefs.append(l);
}
function settings() {
  menu(false);
  prefs.innerHTML = '<h2 id="prefs">' + t(6) + "</h2>";
  dismiss(prefs);
  setting(t(58), "language", names, language(), (code) => {
    language(code);
    navigation();
    settings();
    $("#language").focus();
    refresh();
  });
  setting(
    t(59),
    "theme",
    { light: t(60), dark: t(61), system: t(62) },
    read("theme", "light"),
    theme,
  );
  setting(
    t(165) + " · JPG / WebP",
    "quality",
    Object.fromEntries(
      [50, 60, 70, 75, 80, 85, 90, 95, 100].map((n) => [n, n + "%"]),
    ),
    read("quality", "85"),
  );
  prefs.insertAdjacentHTML(
    "beforeend",
    "<hr><p>" + t(64) + " " + (api ? t(65) : "") + "</p>",
  );
  if (api) button(prefs, t(7), icon(RefreshCw, 17) + t(7), updates);
  button(prefs, t(63), icon(ShieldCheck, 17) + t(63), () => about(true));
  prefs.insertAdjacentHTML(
    "beforeend",
    "<footer>" +
      $("#version").content.textContent +
      ' <a href="https://github.com/Dav1d17/PlyPocket" target="_blank" rel="noreferrer">GitHub ↗</a></footer>',
  );
  if (!prefs.open) prefs.showModal();
}
$("#settings").onclick = settings;
import { setupUpdates } from "./desktop-ui.js";
const { updates, display, refresh } = setupUpdates({
  $,
  api,
  button,
  dismiss,
  icon,
});
navigation();
if (api) {
  $("#updates").hidden = false;
  $("#updates").onclick = updates;
  api.listen(display);
  api.action("status").then((s) => {
    if (s) display(s);
  });
}
import { open } from "./tool-ui.js";
function openTool(i, target) {
  open(i, { target, queue, accepts, overLimit, button, icon, tile });
}
