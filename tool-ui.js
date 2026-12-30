import { PDFDocument } from "pdf-lib";
import {
  createElement,
  Eye,
  ArrowUp,
  ArrowDown,
  X,
  Upload,
  Download,
  Plus,
  RotateCcw,
  Check,
} from "lucide";
import { t, read } from "./i18n.js";
import { withPDF } from "./conversions.js";
import { processFiles, size } from "./engine.js";
import { tools, imgs } from "./catalog.js";
const $ = (s) => document.querySelector(s);
const fields = {
  "Start (seconds)": () => t(133) + " (s)",
  "Duration (seconds)": () => t(136) + " (s)",
  "End (0 = full)": () => t(137) + " (s, 0 = " + t(83) + ")",
  "Frames per second": () => "FPS",
  "Max width (px, 0 = original)": () => t(82) + " (px, 0 = " + t(83) + ")",
  "2 spaces": () => "2",
  "4 spaces": () => "4",
};
function translate(s) {
  if (fields[s]) return fields[s]();
  const [key, unit] = s.split(" (");
  return t(key) + (unit ? " (" + unit : "");
}
function formats(values) {
  const group = document.createElement("fieldset");
  group.className = "formats wide";
  group.innerHTML = "<legend>" + t(174) + "</legend>";
  const hints = {
    JPEG: t(175),
    PNG: t(176),
    WebP: t(177),
    Auto: "JPG / WebP",
    GIF: t(139) + " · 256 " + t(100),
    BMP: "Windows · 24 bit",
    ICO: "Windows · 256 × 256",
    MP4: "MP4 · " + t(4),
    WebM: "WebM · VP8 / VP9",
    MP3: "MP3 · 192 kbps",
    WAV: "PCM · 16 bit",
    OGG: "Opus · 128 kbps",
    CSV: "A,B,C",
    TSV: "A ⇥ B ⇥ C",
    JSON: '[ { "A": "…" } ]',
  };
  for (const value of values) {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "format";
    radio.value = value;
    radio.defaultChecked = value === values[0];
    label.append(radio, value === "JPEG" ? "JPG / JPEG" : t(value));
    const help = document.createElement("small");
    const guides = {
      en: {
        MP4: "Phones and video players",
        WebM: "Video for websites",
        MP3: "Music and podcasts",
        WAV: "Uncompressed audio for editing",
        OGG: "Compact audio with Opus",
        ICO: "Website or Windows icon",
        BMP: "Uncompressed Windows image",
        GIF: "One still image, up to 256 colors",
        CSV: "Spreadsheet with commas",
        TSV: "Spreadsheet with tabs",
        JSON: "One object per row",
      },
      he: {
        MP4: "לטלפונים ולנגני וידאו",
        WebM: "וידאו לאתרי אינטרנט",
        MP3: "מוזיקה ופודקאסטים",
        WAV: "שמע לא דחוס לעריכה",
        OGG: "שמע דחוס בקידוד Opus",
        ICO: "סמל לאתר או ל־Windows",
        BMP: "תמונה לא דחוסה",
        GIF: "תמונה אחת, עד 256 צבעים",
        CSV: "טבלה מופרדת בפסיקים",
        TSV: "טבלה מופרדת בטאבים",
        JSON: "אובייקט לכל שורה",
      },
    };
    help.textContent =
      guides[document.documentElement.lang]?.[value] ?? hints[value];
    label.append(help);
    group.append(label);
  }
  return group;
}
function field(spec) {
  const [label, ...values] = spec.split("|");
  if (label === "Format") return formats(values);
  const l = document.createElement("label");
  l.textContent = translate(label);
  const numeric =
    values.length === 3 &&
    values.every((x) => !isNaN(x)) &&
    Number(values[1]) <= Number(values[0]) &&
    Number(values[0]) <= Number(values[2]);
  let control;
  if (values.length === 1 || numeric) {
    control = document.createElement("input");
    control.required = true;
    control.maxLength = 120;
    if (numeric) {
      control.type = "number";
      control.min = values[1];
      control.max = values[2];
      if (/seconds|full/.test(label)) control.step = "0.01";
    }
    control.defaultValue =
      label === "Quality (%)" ? read("quality", "85") : values[0];
    if (label === "Pages") control.placeholder = "1, 3-5";
  } else {
    control = document.createElement("select");
    for (const value of values)
      control.add(
        new Option(translate(value) + (label === "Rotate" ? "°" : ""), value),
      );
  }
  if (label === "Quality (%)") {
    l.className = "wide quality";
    const help = document.createElement("small");
    help.textContent = t(178);
    l.append(help);
  }
  l.append(control);
  return l;
}
function message(error) {
  const m = error.message || "";
  return t(
    /page|range\. This/i.test(m)
      ? 155
      : /dimension|Crop|width|frame count|smaller/.test(m)
        ? 156
        : /limit|500|200 MB/.test(m)
          ? 157
          : /time|interval/.test(m)
            ? 158
            : /decode|readable|format|type/.test(m)
              ? 76
              : 77,
  );
}
function format(i, list, vals) {
  if (i >= 23) return vals[0] ?? { 28: "TXT", 31: "GZIP", 32: t(83) }[i];
  if (i === 0) return vals[0];
  if (i === 1)
    return vals[0] !== "Auto"
      ? vals[0]
      : list.length
        ? [
            ...new Set(
              list.map((f) => (f.type === "image/jpeg" ? "JPEG" : "WebP")),
            ),
          ].join(" / ")
        : "JPG / WebP";
  return [
    "",
    "",
    "PNG",
    "GIF",
    "PNG",
    "PNG",
    "PNG",
    "PNG",
    "PDF",
    "PDF",
    "PDF · ZIP",
    "PDF",
    "PDF",
    "ZIP",
    t(5),
    t(83),
    "TXT",
    "TXT",
    "JSON",
    "GIF",
    "WAV",
    "HEX · TXT",
    "PNG",
  ][i];
}
export function open(
  i,
  { target, queue, accepts, overLimit, button, icon, tile },
) {
  const modal = $("#tool"),
    panel = $("#panel"),
    [name, , , , , accept = "", specs = [], single] = tools[i],
    min = [3, 9, 16].includes(i) ? 2 : 1;
  let files = [...queue],
    generation = 0,
    unsaved = false,
    inputs = [],
    outputs = [],
    timer;
  const url = (f, arr) => {
    const u = URL.createObjectURL(f);
    arr.push(u);
    return u;
  };
  const release = (arr) => arr.splice(0).forEach((u) => URL.revokeObjectURL(u));
  function confirmDiscard(proceed, label = t(66)) {
    if (!unsaved) return proceed();
    const d = $("#confirm");
    d.innerHTML =
      '<h2 id="question">' +
      t(168) +
      "</h2><p>" +
      t(169) +
      '</p><div class="between"></div>';
    button(d.lastChild, t(167), t(167), () => d.close());
    button(
      d.lastChild,
      label,
      label,
      () => {
        d.close();
        unsaved = false;
        proceed();
      },
      "primary",
    );
    d.showModal();
  }
  const discard = () => confirmDiscard(() => modal.close());
  modal.scrollTop = 0;
  modal.oncancel = (e) => {
    e.preventDefault();
    discard();
  };
  $("#close").onclick = discard;
  modal.onclose = () => {
    generation++;
    clearTimeout(timer);
    release(inputs);
    release(outputs);
    panel.replaceChildren();
    modal.ondrop = null;
    modal.ondragover = null;
    modal.ondragleave = null;
    modal.onclose = null;
    modal.oncancel = null;
    $("#close").onclick = null;
  };
  const allowed =
    accept === imgs
      ? "JPG · PNG · WebP · GIF · BMP · AVIF · SVG · ICO · JFIF"
      : accept === "application/pdf"
        ? "PDF"
        : accept === "video/*"
          ? "MP4 · MOV · WebM · MKV"
          : accept === "audio/*"
            ? "MP3 · WAV · FLAC · OGG"
            : accept || t(5);
  panel.innerHTML =
    '<div class="head">' +
    tile(i) +
    '<h2 id="title">' +
    t(name) +
    "</h2></div><p>" +
    allowed +
    " · " +
    (single ? "1" : min + "–500") +
    " · 200 MB" +
    (accept === imgs ? " · GIF / WebP: " + t(139) : "") +
    '</p><input hidden type="file" accept="' +
    accept +
    '" ' +
    (single ? "" : "multiple") +
    '><button class="drop"></button><div id="filesBar" class="between"></div><div id="list"></div><div id="alert" role="alert"></div><div id="live"></div><form></form><div id="result" role="status"></div>';
  const picker = $("#tool [type=file]"),
    drop = $(".drop"),
    form = $("form"),
    list = $("#list"),
    bar = $("#filesBar"),
    result = $("#result"),
    alert = $("#alert"),
    live = $("#live");
  const labels = specs.map(field);
  form.append(...labels);
  const requested = [...form.querySelectorAll('input[name="format"]')].find(
    (radio) => radio.value.toUpperCase() === target,
  );
  if (requested) {
    for (const radio of form.elements.format)
      radio.defaultChecked = radio === requested;
  }
  const values = () =>
    labels.map((l) =>
      l.matches("fieldset") ? form.elements.format.value : l.lastChild.value,
    );
  const meta = document.createElement("div");
  meta.className = "between wide";
  const note = document.createElement("span");
  meta.append(note);
  form.append(meta);
  if (labels.length)
    button(meta, t(159), icon(RotateCcw, 15) + t(159), () => {
      const before = values();
      form.reset();
      if (values().every((value, j) => value === before[j])) return;
      restore(before);
      confirmDiscard(() => {
        form.reset();
        change();
      }, t(159));
    });
  const submit = document.createElement("button");
  submit.className = "primary";
  submit.textContent = t(name);
  form.append(submit);
  function add(source) {
    const incoming = [...source];
    if (!incoming.length) return;
    const next = single ? incoming : [...files, ...incoming];
    const invalid = incoming.find((f) => !accepts(i, f));
    if (single && incoming.length > 1) alert.textContent = t(75);
    else if (overLimit(next)) alert.textContent = t(157) + " · 500 / 200 MB";
    else if (invalid) alert.textContent = t(76) + " · " + invalid.name;
    else
      confirmDiscard(
        () => {
          files = next;
          refresh();
        },
        single ? t(14) : t(67),
      );
  }
  picker.onchange = () => {
    add(picker.files);
    picker.value = "";
  };
  drop.onclick = () => picker.click();
  modal.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add("over");
  };
  modal.ondragleave = () => drop.classList.remove("over");
  modal.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    modal.ondragleave();
    add(e.dataTransfer.files);
  };
  async function previewPDF(file) {
    const viewer = document.createElement("dialog");
    viewer.className = "pdfPreview";
    viewer.setAttribute("aria-label", t(161) + " · " + file.name);
    const name = document.createElement("bdi");
    name.textContent = file.name;
    const page = document.createElement("div");
    page.textContent = t(72);
    const controls = document.createElement("div");
    controls.className = "between";
    viewer.append(name, page, controls);
    button(viewer, t(66), icon(X), () => viewer.close(), "dismiss");
    document.body.append(viewer);
    const closed = new Promise((resolve) => {
      viewer.onclose = () => {
        viewer.remove();
        resolve();
      };
    });
    viewer.showModal();
    try {
      await withPDF(file, async (doc) => {
        let current = 1;
        const prev = button(controls, t(126), "−", () => draw(current - 1));
        const counter = document.createElement("span");
        counter.setAttribute("aria-live", "polite");
        controls.append(counter);
        const next = button(controls, t(126), "+", () => draw(current + 1));
        async function draw(n) {
          if (!viewer.open) return;
          prev.disabled = next.disabled = true;
          current = n;
          counter.textContent = t(126) + " " + n + " / " + doc.numPages;
          for (const [btn, offset] of [
            [prev, -1],
            [next, 1],
          ])
            btn.setAttribute("aria-label", t(126) + " " + (n + offset));
          page.textContent = t(72);
          try {
            const pdfPage = await doc.getPage(n);
            const { width, height } = pdfPage.getViewport({ scale: 1 });
            const viewport = pdfPage.getViewport({
              scale: Math.min(1000 / width, 1400 / height),
            });
            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            await pdfPage.render({
              canvasContext: canvas.getContext("2d"),
              viewport,
            }).promise;
            pdfPage.cleanup();
            page.replaceChildren(canvas);
          } catch {
            page.textContent = t(77);
          }
          prev.disabled = n === 1;
          next.disabled = n === doc.numPages;
        }
        await draw(1);
        await closed;
      });
    } catch {
      page.textContent = t(77);
    }
  }
  function refresh() {
    if ([23, 25, 30].includes(i)) {
      // Don't offer a container or table conversion back to the same type.
      const ext = files[0]?.name.split(".").pop().toLowerCase();
      const radios = [...form.querySelectorAll('input[name="format"]')];
      for (const radio of radios) {
        radio.disabled = radio.value.toLowerCase() === ext;
        radio.parentElement.hidden = radio.disabled;
      }
      const first =
        requested && !requested.disabled
          ? requested
          : radios.find((r) => !r.disabled);
      const selected = radios.find((r) => r.checked && !r.disabled);
      for (const radio of radios) radio.defaultChecked = radio === first;
      (selected || first).checked = true;
    }
    release(inputs);
    bar.replaceChildren();
    list.replaceChildren();
    drop.classList.toggle("compact", files.length > 0);
    drop.innerHTML = files.length
      ? icon(Plus, 18) + (single ? t(14) : t(67))
      : icon(Upload, 25) + t(14) + "<small>" + t(12) + "</small>";
    if (files.length) {
      bar.append(
        t(5) +
          " · " +
          files.length +
          " · " +
          size(files.reduce((s, f) => s + f.size, 0)),
      );
      button(bar, t(16), t(16), () =>
        confirmDiscard(() => {
          files = [];
          refresh();
        }, t(16)),
      );
    }
    files.forEach((f, j) => {
      const row = document.createElement("div");
      row.className = "row";
      const small = document.createElement("small");
      small.dir = "ltr";
      small.textContent = size(f.size);
      if (accept === imgs) {
        const img = new Image();
        img.alt = "";
        img.loading = "lazy";
        img.onload = () =>
          (small.textContent +=
            " · " + img.naturalWidth + "×" + img.naturalHeight);
        img.src = url(f, inputs);
        row.append(img);
      } else if (accept === "application/pdf") {
        f.arrayBuffer()
          .then((data) => PDFDocument.load(data))
          .then(
            (doc) =>
              (small.textContent += " · " + t(28) + " " + doc.getPageCount()),
          )
          .catch(() => (small.textContent += " · " + t(77)));
      }
      const span = document.createElement("span");
      span.dir = "auto";
      span.textContent = f.name;
      row.append(span, small);
      if (accept === "application/pdf")
        button(row, t(161) + " · " + f.name, icon(Eye, 17), () =>
          previewPDF(f),
        );
      for (const [key, ic, d] of [
        [69, ArrowUp, -1],
        [70, ArrowDown, 1],
        [68, X, 0],
      ]) {
        if (!files[j + d]) continue;
        button(row, t(key) + " · " + f.name, icon(ic, 17), () =>
          confirmDiscard(() => {
            if (d) [files[j], files[j + d]] = [files[j + d], files[j]];
            else files.splice(j, 1);
            refresh();
            const moved = list.children[Math.min(files.length - 1, j + d)];
            const target =
              moved?.querySelector('[data-move="' + d + '"]') ||
              moved?.querySelector('[data-move="' + -d + '"]');
            (target || drop).focus();
          }, t(key)),
        ).dataset.move = d;
      }
      list.append(row);
    });
    if (files.length && [19, 20].includes(i)) {
      const media = document.createElement(i === 19 ? "video" : "audio");
      media.src = url(files[0], inputs);
      media.controls = true;
      media.className = "preview";
      list.append(media);
    }
    change();
  }
  function change() {
    const id = ++generation;
    clearTimeout(timer);
    release(outputs);
    live.replaceChildren();
    result.replaceChildren();
    alert.textContent = "";
    unsaved = false;
    const mode = values()[0];
    if (i === 2) {
      labels[1].hidden = ["Height only", "Percentage"].includes(mode);
      labels[2].hidden = ["Width only", "Percentage"].includes(mode);
      labels[3].hidden = mode !== "Percentage";
    }
    if (i === 4)
      labels.slice(1).forEach((l) => (l.hidden = mode !== "Custom pixels"));
    if (i === 0) labels[1].hidden = !["WebP", "JPEG"].includes(mode);
    labels.forEach((l) => {
      if (!l.matches("fieldset")) l.lastChild.disabled = l.hidden;
    });
    submit.disabled = files.length < min;
    const fmt = format(i, files, values());
    if (i === 0 || (i >= 23 && specs.length))
      submit.textContent = t(21) + " → " + fmt;
    note.textContent =
      t(160) +
      " · " +
      fmt +
      (fmt.includes("JPEG") || (["GIF", "PDF"].includes(fmt) && accept === imgs)
        ? " · " + t(123)
        : "") +
      (i === 11 ? " · 1, 3-5" : "");
    if (min === 2 && files.length < min) result.textContent = t(74);
    if (
      files.length &&
      [4, 5, 6, 7].includes(i) &&
      files[0].size < 8 * 1024 * 1024 &&
      form.checkValidity()
    ) {
      timer = setTimeout(async () => {
        try {
          const [f] = await processFiles(
            name,
            [files[0]],
            values(),
            () => generation !== id,
          );
          if (generation !== id) return;
          const img = new Image();
          img.alt = t(161);
          img.className = "preview";
          img.src = url(f, outputs);
          live.append(img);
        } catch (e) {
          if (id === generation) alert.textContent = message(e);
        }
      }, 300);
    }
  }
  function restore(settings) {
    labels.forEach((label, j) => {
      if (label.matches("fieldset")) form.elements.format.value = settings[j];
      else label.lastChild.value = settings[j];
    });
  }
  let outputSettings;
  form.oninput = () => {
    if (!unsaved) return change();
    const next = values();
    restore(outputSettings);
    confirmDiscard(() => {
      restore(next);
      change();
    }, t(22));
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    if (unsaved)
      return confirmDiscard(() => form.requestSubmit(), submit.textContent);
    const id = ++generation;
    clearTimeout(timer);
    release(outputs);
    unsaved = false;
    live.replaceChildren();
    alert.textContent = "";
    submit.disabled = true;
    result.textContent = t(72);
    button(result, t(167), t(167), change);
    try {
      await new Promise((r) => setTimeout(r, 24));
      if (id !== generation) return;
      const output = await processFiles(
        name,
        [...files],
        values(),
        () => generation !== id,
      );
      if (id !== generation) return;
      result.replaceChildren();
      const heading = document.createElement("b");
      heading.textContent = t(73);
      result.append(heading);
      const real = output.filter((f) => f.type !== "application/zip");
      if ([0, 1, 2, 4, 5, 6, 7, 22].includes(i)) {
        const before = files.reduce((s, f) => s + f.size, 0),
          after = real.reduce((s, f) => s + f.size, 0);
        const p = document.createElement("p");
        p.dir = "ltr";
        p.textContent =
          size(before) +
          " → " +
          size(after) +
          (after === before
            ? ""
            : " · " +
              Math.abs(100 - (after / before) * 100).toFixed(1) +
              "% " +
              t(after > before ? 79 : 78));
        result.append(p);
      }
      const first = real[0];
      if (first && /^image\/(png|gif|jpeg|webp)$/.test(first.type)) {
        const img = new Image();
        img.alt = t(161);
        img.className = "preview";
        img.onload = () => {
          heading.innerHTML +=
            ' · <bdi dir="ltr">' +
            img.naturalWidth +
            "×" +
            img.naturalHeight +
            "</bdi>";
          result.scrollIntoView({ block: "start" });
        };
        img.src = url(first, outputs);
        result.append(img);
      } else if (first?.type.startsWith("audio/")) {
        const a = document.createElement("audio");
        a.controls = true;
        a.src = url(first, outputs);
        result.append(a);
      }
      if ([16, 17, 21].includes(i)) {
        const pre = document.createElement("pre");
        const text = await first.text();
        if (id !== generation) return;
        pre.textContent = text;
        result.append(pre);
      }
      const pending = new Set(output);
      outputSettings = values();
      unsaved = true;
      for (const f of output) {
        const a = document.createElement("a");
        a.className = "save";
        a.href = url(f, outputs);
        a.download = f.name;
        const all = f.type === "application/zip" && output.length > 1;
        a.innerHTML =
          icon(Download, 18) +
          '<span></span><small dir="ltr">' +
          size(f.size) +
          "</small>";
        a.querySelector("span").textContent =
          t(all ? 164 : 71) + " · " + f.name;
        a.onclick = () => {
          if (all) pending.clear();
          else {
            pending.delete(f);
            if (output[0].type === "application/zip") pending.delete(output[0]);
          }
          unsaved = pending.size > 0;
        };
        result.append(a);
      }
      result.scrollIntoView({ block: "start" });
    } catch (err) {
      if (id === generation) {
        result.replaceChildren();
        alert.textContent =
          message(err) + (err.fileName ? " · " + err.fileName : "");
        alert.scrollIntoView({ block: "nearest" });
      }
    } finally {
      if (id === generation) submit.disabled = false;
    }
  };
  refresh();
  modal.showModal();
}
