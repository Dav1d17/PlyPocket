import dictionaries from "./locales/data.json";
export const names = {
  en: "English",
  zh: "简体中文",
  hi: "हिन्दी",
  es: "Español",
  he: "עברית",
  ar: "العربية",
  fr: "Français",
  bn: "বাংলা",
  pt: "Português",
  ru: "Русский",
  id: "Bahasa Indonesia",
  ur: "اردو",
  de: "Deutsch",
  ja: "日本語",
  pcm: "Naijá",
  arz: "العربية المصرية",
  mr: "मराठी",
  vi: "Tiếng Việt",
  te: "తెలుగు",
  ha: "Hausa",
  tr: "Türkçe",
};
export function read(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
let lang = read("language", "en");
if (!Object.hasOwn(dictionaries, lang)) lang = "en";
export function language(code = lang) {
  lang = code;
  document.documentElement.lang = lang;
  document.documentElement.dir = ["ar", "ur", "arz", "he"].includes(lang)
    ? "rtl"
    : "ltr";
  return lang;
}
export function t(key) {
  const i = typeof key === "number" ? key : dictionaries.en.indexOf(key);
  return dictionaries[lang][i] ?? key;
}
language();
