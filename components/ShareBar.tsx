"use client";
import { useState } from "react";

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
        return;
      }
      if (navigator.share) { await navigator.share({ text: caption, url: link }); return; }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    copy(`${caption} ${link}`, "Link and caption copied");
  }
  async function copy(text: string, ok: string) {
    try { await navigator.clipboard.writeText(text); say(ok); } catch { say("Copy failed"); }
  }
  async function copyImage() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": fetch(imagePath).then((r) => r.blob()) })]);
      say("Image copied");
    } catch { say("Your browser can't copy images; use Download"); }
  }

  return (
    <div className="share">
      <button className="btn" onClick={share}>Share</button>
      <a className="btn alt" href={downloadPath}>Download image</a>
      <button className="chip" onClick={copyImage}>Copy image</button>
      <button className="chip" onClick={() => copy(url(), "Link copied")}>Copy link</button>
      <a className="chip" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.currentTarget.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}&url=${encodeURIComponent(url())}`; }}>Post on X</a>
      <span className="status" role="status">{msg}</span>
    </div>
  );
}
