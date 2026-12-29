import { t, read, save } from "./i18n.js";
import { RefreshCw } from "lucide";
export function setupUpdates({ $, api, button, dismiss, icon }) {
  const ud = $("#updateDialog");
  let last, later;
  function display(s, auto = true) {
    last = s;
    const { status, version, next, progress, notes, portable } = s;
    const [key, cmd, action, detail] = {
      idle: [7, "check", 140],
      checking: [141],
      current: [142, "check", 140],
      available: [143, "download", 170, portable ? 144 : null],
      downloading: [146],
      ready: [147, "install", 149, 148],
      saved: [150, null, 66, 151],
      error: [152, "check", 153],
    }[status];
    const offer = status === "available";
    const active =
      status === "ready" ||
      (offer && next !== later && next !== read("skipVersion", ""));
    $("#updates").innerHTML =
      icon(RefreshCw, 18) +
      (active ? t(key) : status === "downloading" ? progress + "%" : t(7));
    $("#updates").classList.toggle("notify", active);
    if (status === "downloading" && ud.querySelector("progress")) {
      ud.querySelector("progress").value = progress;
      return;
    }
    ud.innerHTML =
      '<h2 id="updateTitle">' +
      t(key) +
      "</h2><p>PlyPocket " +
      version +
      (next ? " → " + next : "") +
      " · GitHub</p>";
    if (!offer) {
      dismiss(ud);
      ud.querySelector(".dismiss").id = "dismiss";
    }
    ud.oncancel = offer ? () => defer(false) : null;
    function defer(skip) {
      later = next;
      save("skipVersion", skip ? next : "");
      ud.close();
      display(s, false);
    }
    if (next) {
      const ul = document.createElement("ul");
      for (const note of notes || []) {
        const li = document.createElement("li");
        li.dir = "auto";
        li.textContent = note;
        ul.append(li);
      }
      ud.append(ul);
    }
    if (detail) ud.insertAdjacentHTML("beforeend", "<p>" + t(detail) + "</p>");
    if (status === "downloading")
      ud.insertAdjacentHTML(
        "beforeend",
        '<progress max="100" value="' + progress + '"></progress>',
      );
    if (action)
      button(
        ud,
        t(action),
        t(action),
        () => (cmd ? api.action(cmd) : ud.close()),
        "primary",
      );
    if (offer) {
      const choices = document.createElement("div");
      choices.className = "defer";
      button(choices, t(171), t(171), () => defer(false));
      button(choices, t(172), t(172), () => defer(true));
      ud.append(choices);
    }
    if (auto && active && !$("dialog[open]")) ud.showModal();
  }
  function updates() {
    ud.showModal();
    if (last?.status === "idle") api.action("check");
  }
  return {
    updates,
    display,
    refresh: () => {
      if (last) display(last, false);
    },
  };
}
