import { RefreshCw, createElement } from "lucide";
const api = window.desktop;
if (api) {
  const $ = (s) => document.querySelector(s);
  $("section p").innerHTML =
    "Convert, compress, and create on your computer.<br>Your files stay on your device.";
  const badge = document.createElement("button");
  badge.id = "updates";
  badge.style.cssText = "font-size:14px;color:var(--accent)";
  $("#privacy").before(badge);
  const modal = document.createElement("dialog");
  modal.innerHTML =
    '<button id="dismiss" style="float:right">Close</button><h2></h2><p></p><ul style="padding-left:20px;line-height:1.7"></ul><progress style="width:100%" max="100"></progress><p class="hint"></p><button class="save" style="width:100%"></button>';
  document.body.append(modal);
  modal.querySelector("#dismiss").onclick = () => modal.close();
  const action = modal.querySelector(".save");
  let last;
  function display(s) {
    last = s;
    const { status, next, portable, version, notes, progress } = s;
    const active = ["available", "ready"].includes(status);
    badge.replaceChildren(
      createElement(RefreshCw, { width: 16, height: 16 }),
      active
        ? "Update " + next
        : status === "downloading"
          ? progress + "%"
          : "Updates",
    );
    $("footer").firstChild.textContent =
      "PlyPocket v" + version + (portable ? " · Portable" : "");
    const [title, body, label, command] = {
      idle: ["Updates", "Version " + version, "Check for updates", "check"],
      checking: ["Checking for updates…", "Contacting GitHub Releases."],
      current: [
        "You’re up to date",
        "PlyPocket " + version + " is the latest stable version.",
        "Check again",
        "check",
      ],
      available: [
        "What’s new in " + next,
        "You’re using " +
          version +
          "." +
          (portable
            ? " Save the new portable app alongside this version."
            : ""),
        portable ? "Save new EXE" : "Download update",
        "download",
      ],
      downloading: [
        "Downloading " + next,
        progress +
          "% downloaded. Keep PlyPocket open until verification finishes.",
      ],
      ready: [
        "Ready to install",
        "Save your work first. PlyPocket will close and open the installer. Select Run PlyPocket at the end to reopen it.",
        "Close and install",
        "install",
      ],
      saved: [
        "Download verified",
        "Open the new EXE from the folder shown in Explorer after closing this copy.",
        "Done",
        "close",
      ],
      error: [
        "Update unavailable",
        s.failed === "check"
          ? "Could not check GitHub. Your tools still work offline."
          : "The update could not be completed. Check your connection and choose an unused filename for portable downloads.",
        "Try again",
        "check",
      ],
    }[status];
    modal.querySelector("h2").textContent = title;
    modal.querySelector("p").textContent = body;
    const list = modal.querySelector("ul");
    list.replaceChildren();
    if (next)
      for (const note of notes?.length
        ? notes
        : ["A new stable version is available."]) {
        const li = document.createElement("li");
        li.textContent = note;
        list.append(li);
      }
    const bar = modal.querySelector("progress");
    bar.hidden = status !== "downloading";
    bar.value = progress || 0;
    modal.querySelector(".hint").textContent =
      "Update source · Dav1d17 / PlyPocket on GitHub";
    action.hidden = !label;
    action.textContent = label || "";
    action.onclick = () =>
      command === "close" ? modal.close() : api.action(command);
    if (active && !document.querySelector("dialog[open]")) modal.showModal();
  }
  badge.onclick = () => {
    modal.showModal();
    if (last?.status === "idle") api.action("check");
  };
  api.listen(display);
  api.action("status").then((s) => {
    if (!last) display(s);
  });
}
