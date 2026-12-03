"use client";
import { useState } from "react";
import { track } from "@/lib/analytics/track";

export function ShareBar({ path, caption, imagePath, downloadPath }: { path: string; caption: string; imagePath: string; downloadPath: string }) {
  const [msg, setMsg] = useState("");
  const url = () => new URL(path, window.location.origin).toString();
  const say = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };

  async function share() {
    const link = url();
    try {
      const blob = await (await fetch(imagePath)).blob();
      const file = new File([blob], "standings.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${caption} ${link}` });
        track("share", { m: "image" });
        return;
      }
      if (navigator.share) { await navigator.share({ text: caption, url: link }); track("share", { m: "link" }); return; }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    copy(`${caption} ${link}`, "Link and caption copied");
    track("share", { m: "copied" });
  }
  async function copy(text: string, ok: string) {
    try { await navigator.clipboard.writeText(text); say(ok); } catch { say("Copy failed"); }
  }
  async function copyImage() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": fetch(imagePath).then((r) => r.blob()) })]);
      say("Image copied");
      track("copy_image");
    } catch { say("Your browser can't copy images; use Download"); }
  }

  return (
    <div className="share">
      <button className="btn" onClick={share}>Share</button>
      <a className="btn alt" href={downloadPath} onClick={() => track("download_image")}>Download<span className="desk">&nbsp;image</span></a>
      <button className="chip desk" onClick={copyImage}>Copy image</button>
      <button className="chip desk" onClick={() => { copy(url(), "Link copied"); track("copy_link"); }}>Copy link</button>
      <a className="chip x" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.currentTarget.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}&url=${encodeURIComponent(url())}`; track("post_x"); }}>Post on X</a>
      <span className="status" role="status">{msg}</span>
    </div>
  );
}
