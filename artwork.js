// Small illustrations shared by the shortcuts and their tool dialogs.
const photo =
  '<rect x="5" y="9" width="38" height="30" rx="5" fill="currentColor"/><circle cx="15" cy="18" r="4" fill="#ffe395"/><path d="M8 34l10-10 6 5 7-9 9 12v4H8Z" fill="white"/>';
const badge = (text, color) =>
  '<rect x="17" y="27" width="31" height="17" rx="4" fill="' +
  color +
  '"/><text x="32.5" y="39" text-anchor="middle" direction="ltr" font-family="Arial" font-size="11" font-weight="bold" fill="white">' +
  text +
  "</text>";
const ink = "#292952",
  gold = "#ffbd41",
  white = "#fff",
  violet = "#5e38c8",
  rose = "#ce3075",
  main = "currentColor";
const rect = (x, y, w, h, r = 4, c = main) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path = (d, c = main) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c = white, w = 3) =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const place = (art, x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
const page =
  path("M6 7Q6 3 10 3H27L38 14V39Q38 43 34 43H10Q6 43 6 39Z") +
  path("M27 3V14H38", "#ffb9c4") +
  line("M13 20H30M13 26H25M13 32H20");
const film =
  rect(2, 6, 42, 33, 5) +
  path("M17 14V31L31 22Z", white) +
  line("M8 12v2m0 7v2m0 7v2M38 12v2m0 7v2m0 7v2", "#ffd3ef", 3);
const wave = line("M9 23v4m6-11v18m6-24v29m6-22v15m6-12v8m6-12v17", main, 4);
const rotate = dot(33, 32, 14, ink) + line("M26 32a7 7 0 1 1 7 7M26 26v6h6");
const folder = path(
  "M3 13Q3 8 8 8H20L25 13H40Q45 13 45 18V37Q45 42 40 42H8Q3 42 3 37Z",
  main,
);
const zipped =
  folder +
  rect(3, 18, 42, 24, 4, "#ab85f7") +
  line("M16 9h4m-4 6h4m-4 6h4m-4 6h4", ink, 4) +
  rect(14, 30, 8, 9, 2, white);
const opened =
  folder +
  rect(10, 5, 26, 29, 3, white) +
  line("M23 24V5M16 12l7-7 7 7", ink, 4) +
  path("M3 40L9 23H47L41 42H6Z", "#a782fa");
const note =
  path("M17 9L39 4V32H34V14L22 17V37H17Z") +
  dot(14, 36, 8, main) +
  dot(31, 31, 8, main);
const arrow = line("M23 33h18m-6-6 6 6-6 6", white, 3);
export const designs = {
  crop:
    place(photo, 7, 1, 0.8) +
    line("M10 4V37H44M4 11H37V44", ink, 4) +
    rect(12, 13, 23, 22, 1, "#ffffff52"),
  rotateImage: place(photo, -2, -3, 0.94) + rotate,
  filters:
    dot(24, 16, 14, "#f8715e") +
    dot(15, 31, 14, "#ffb92b") +
    dot(33, 31, 14, "#5560ec") +
    path("M24 20Q34 24 24 36Q14 24 24 20", white),
  watermark:
    place(photo, 0, -5, 0.92) +
    path("M23 31Q30 27 27 21A7 7 0 1 1 39 21Q36 27 43 31L46 36H20Z", ink) +
    rect(19, 38, 28, 5, 2, rose),
  merge:
    place(page, 0, 0, 0.79) +
    place(page, 13, 10, 0.85) +
    dot(35, 33, 12, ink) +
    line("M35 27v12m-6-6h12", white, 4),
  split:
    place(page, -2, 2, 0.62) +
    place(page, 23, 16, 0.62) +
    line("M26 12H42V24M36 18l6 6 5-6M21 36H6V24M1 30l5-6 5 6", ink, 3),
  extractPages:
    rect(3, 3, 30, 38, 4, "#ffabb1") +
    place(page, 3, 2, 0.97) +
    dot(35, 34, 12, ink) +
    line("M29 34l4 4 8-9", white, 4),
  rotatePdf: page + rotate,
  zip: zipped + badge("ZIP", ink),
  unzip: opened + badge("ZIP", ink),
  rename:
    rect(2, 10, 39, 28, 6) +
    line("M9 19h20M9 26h9") +
    path("M20 43L23 33L40 16L47 23L30 40Z", gold) +
    path("M20 43L23 33L30 40Z M38 18L42 14L49 21L45 25Z", ink),
  duplicates:
    rect(4, 5, 26, 32, 4, "#ffb65c") +
    rect(14, 12, 27, 32, 4) +
    line("M21 24H34M21 31H34", white, 4),
  checksum:
    place(page, -2, 0, 0.91) +
    path("M32 17L46 22V30Q46 40 32 46Q18 40 18 30V22Z", ink) +
    line("M25 31l5 5 9-11", "#64efbd", 4),
  json:
    rect(2, 5, 44, 38, 7) +
    line(
      "M16 12Q11 12 11 19Q11 24 7 24Q11 24 11 29Q11 36 16 36M32 12Q37 12 37 19Q37 24 41 24Q37 24 37 29Q37 36 32 36",
    ) +
    dot(24, 19, 2.5, gold) +
    dot(24, 29, 2.5, gold),
  videoGif: film + badge("GIF", "#661451"),
  wav: place(wave, -1, -5) + badge("WAV", ink),
  palette:
    rect(4, 5, 40, 38, 7, ink) +
    rect(8, 9, 14, 13, 3, "#ff745b") +
    rect(26, 9, 14, 13, 3, gold) +
    rect(8, 26, 14, 13, 3, "#51dabb") +
    rect(26, 26, 14, 13, 3, "#a89fff"),
  metadata:
    place(photo, 0, -4, 0.95) +
    path("M17 36L32 19Q35 16 38 19L45 26Q47 28 44 31L32 43H24Z", ink) +
    path("M17 36L24 28L36 39L32 43H24Z", "#ff96ae") +
    line("M25 44H45", ink),
  video: film + rect(19, 22, 29, 22, 6, ink) + arrow,
  soundtrack:
    place(film, 0, -1, 0.85) +
    dot(34, 32, 14, white) +
    place(note, 15, 11, 0.83),
  audio: note + rect(20, 23, 28, 21, 5, ink) + arrow,
  still:
    place(film, 0, -3, 0.9) +
    rect(16, 21, 31, 25, 4, white) +
    place(photo, 13, 17, 0.78),
  pdfImages:
    page +
    rect(14, 19, 33, 26, 4, ink) +
    path("M16 41L24 30L30 35L37 26L45 41Z", "#79d6ff") +
    dot(22, 26, 3, gold),
  pdfText:
    page +
    rect(19, 21, 28, 25, 4, ink) +
    line("M26 29V27H40V29M33 27V40M29 40H37"),
  frames:
    rect(12, 3, 33, 28, 4, "#ea92c3") +
    rect(7, 9, 33, 28, 4, "#cf539e") +
    rect(2, 15, 33, 28, 4, "#881766") +
    path("M14 21V37L27 29Z", white) +
    line("M40 34V44M35 39H45", ink),
  table:
    rect(3, 5, 40, 36, 5) +
    rect(6, 14, 34, 24, 2, white) +
    line("M16 14V38M28 14V38M6 22H40M6 30H40", main, 2) +
    rect(19, 23, 29, 22, 5, ink) +
    arrow,
  gzip:
    rect(5, 4, 34, 39, 6) +
    line("M21 7v15m-6-6 6 6 6-6M12 28h17", white, 4) +
    badge("GZ", violet),
  gunzip:
    rect(4, 16, 36, 27, 5) +
    rect(10, 10, 24, 23, 2, white) +
    line("M22 24V4m-7 7 7-7 7 7", ink, 4) +
    badge("GZ", violet),

  convert:
    photo +
    '<path d="M22 32h19l-6-6m6 6-6 6" stroke="#3927b9" stroke-width="8" stroke-linecap="round"/><path d="M22 32h19l-6-6m6 6-6 6" stroke="white" stroke-width="3" stroke-linecap="round"/>',
  compress:
    '<rect x="7" y="15" width="34" height="18" rx="5" fill="currentColor"/><path d="M24 2v10m-5-5 5 5 5-5M24 46V36m-5 5 5-5 5 5" stroke="#18457c" stroke-width="3.5" stroke-linecap="round"/><path d="M12 24h24" stroke="white" stroke-width="3" stroke-dasharray="4 2"/>',
  resize:
    '<rect x="5" y="5" width="38" height="38" rx="5" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/><rect x="5" y="22" width="23" height="21" rx="4" fill="#eb801e"/><path d="M18 29l17-17H24m11 0v11" stroke="#8f3800" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  imagesPdf: photo + badge("PDF", "#c22243"),
  gif:
    '<rect x="9" y="6" width="33" height="28" rx="5" fill="#e890c9" transform="rotate(12 25 20)"/><rect x="3" y="10" width="34" height="29" rx="5" fill="currentColor"/><path d="M14 16v16l13-8Z" fill="white"/>' +
    badge("GIF", "#601367"),
};
export function artwork(design) {
  return (
    '<svg viewBox="0 0 48 48" width="36" height="36" fill="none" aria-hidden="true">' +
    design +
    "</svg>"
  );
}
