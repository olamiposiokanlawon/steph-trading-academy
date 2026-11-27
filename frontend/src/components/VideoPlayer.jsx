// Turns a stored URL into the right player. Supports YouTube, Vimeo, Bunny/Cloudflare/other embed URLs and direct video files.
function toEmbed(url) {
  try {
    const u = new URL(url);
    const h = u.hostname.replace("www.", "");
    if (h === "youtu.be") return { type: "iframe", src: `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}` };
    if (h.endsWith("youtube.com")) {
      const id = u.searchParams.get("v") || (u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : null);
      if (id) return { type: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (h === "vimeo.com") { const id = u.pathname.split("/").filter(Boolean)[0]; if (/^\d+$/.test(id)) return { type: "iframe", src: `https://player.vimeo.com/video/${id}` }; }
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u.pathname)) return { type: "video", src: url };
    return { type: "iframe", src: url }; // e.g. iframe.mediadelivery.net/embed/..., Cloudflare Stream, player.vimeo.com
  } catch { return null; }
}

export default function VideoPlayer({ url, title }) {
  if (!url) return <div className="video empty-video"><p>The video for this lesson hasn't been added yet.</p></div>;
  const v = toEmbed(url);
  if (!v) return <div className="video empty-video"><p>This video link looks invalid. Please contact support.</p></div>;
  return (
    <div className="video">
      {v.type === "video" ? <video src={v.src} controls controlsList="nodownload" preload="metadata" />
        : <iframe src={v.src} title={title} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />}
    </div>
  );
}
