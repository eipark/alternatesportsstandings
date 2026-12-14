"use client";
import { useState, type ReactNode } from "react";
import { track } from "@/lib/analytics/track";
import { SITE_X } from "@/lib/handles";

/* 24px line icons (stroke = currentColor). */
const I = {
  share: <><path d="M12 3v12" /><path d="m7 8 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>,
  download: <><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-4.5-4.5L6 21" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>,
};
const Icon = ({ d }: { d: ReactNode }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const XLogo = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.2L23.3 22h-6.7l-5.2-6.8L5.4 22H2.3l7.7-8.8L1.9 2h6.8l4.7 6.2L18.9 2Zm-1.2 18h1.9L7.4 3.9H5.4L17.7 20Z" /></svg>
);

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
      <button className="btn" onClick={share}><Icon d={I.share} />Share</button>
      <a className="ic" href={downloadPath} onClick={() => track("download_image")} aria-label="Download image" title="Download image"><Icon d={I.download} /></a>
      <button className="ic desk" onClick={copyImage} aria-label="Copy image" title="Copy image"><Icon d={I.image} /></button>
      <button className="ic desk" onClick={() => { copy(url(), "Link copied"); track("copy_link"); }} aria-label="Copy link" title="Copy link"><Icon d={I.link} /></button>
      <a className="ic x" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}&via=${SITE_X}`} target="_blank" rel="noopener noreferrer" aria-label="Post on X" title="Post on X" onClick={(e) => { e.currentTarget.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}&url=${encodeURIComponent(url())}&via=${SITE_X}`; track("post_x"); }}><XLogo /></a>
      <span className="status" role="status">{msg}</span>
    </div>
  );
}
