import gifenc from "gifenc";
const { GIFEncoder, quantize, applyPalette } = gifenc;
function waitFor(video, event) {
  return new Promise((resolve, reject) => {
    function finish(e) {
      clearTimeout(timer);
      video.removeEventListener(event, finish);
      video.removeEventListener("error", finish);
      if (e?.type === event) resolve();
      else
        reject(
          Error(
            "Video could not be decoded. Try a different MP4 or WebM file.",
          ),
        );
    }
    const timer = setTimeout(finish, 12000);
    video.addEventListener(event, finish);
    video.addEventListener("error", finish);
  });
}
export async function snapshot(file, start, save) {
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  try {
    video.muted = true;
    const loaded = waitFor(video, "loadeddata");
    video.src = url;
    await loaded;
    if (start >= video.duration) throw Error("Invalid time");
    if (start > 0) {
      const seek = waitFor(video, "seeked");
      video.currentTime = +start;
      await seek;
    }
    await save(video.videoWidth, video.videoHeight, (ctx) =>
      ctx.drawImage(video, 0, 0),
    );
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
export async function videoGif(file, [start, seconds, width, fps], cancel) {
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  try {
    video.muted = true;
    video.preload = "auto";
    const loaded = waitFor(video, "loadeddata");
    video.src = url;
    await loaded;
    const end = Math.min(video.duration, +start + Number(seconds));
    if (!(end > +start)) throw Error("Choose a start time inside the video.");
    const c = document.createElement("canvas");
    c.width = +width;
    c.height = Math.max(
      1,
      Math.round((c.width * video.videoHeight) / video.videoWidth),
    );
    const count = Math.ceil((end - start) * fps);
    if (c.width * c.height * count > 64000000 || c.height > 8192)
      throw Error("Choose a shorter clip or reduce width or frame rate.");
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const gif = GIFEncoder();
    for (let i = 0; i < count; i++) {
      if (cancel()) throw Error("Canceled.");
      const seek = waitFor(video, "seeked");
      video.currentTime = Number(start) + i / fps;
      await seek;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const data = ctx.getImageData(0, 0, c.width, c.height).data,
        palette = quantize(data, 256);
      gif.writeFrame(applyPalette(data, palette), c.width, c.height, {
        palette,
        delay: 1000 / fps,
      });
    }
    gif.finish();
    return new File([gif.bytes()], "clip.gif", { type: "image/gif" });
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
