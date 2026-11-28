import "../styles/offer.css";

export function youTubeId(url) {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^(www|m)\./, "");
    let id = null;
    if (h === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (h.endsWith("youtube.com") || h.endsWith("youtube-nocookie.com")) {
      id = u.pathname === "/watch" ? u.searchParams.get("v") : (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

/** Real YouTube player: thumbnail, play button and native controls (iframe), with a "watch on YouTube" fallback link. */
export default function YouTubeEmbed({ url, title = "Video" }) {
  const id = youTubeId(url);
  if (!id) return null;
  return (
    <>
      <div className="yt">
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`} title={title} loading="lazy" allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" />
      </div>
      <p className="yt-fallback"><a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Video not playing? Watch it on YouTube</a></p>
    </>
  );
}
