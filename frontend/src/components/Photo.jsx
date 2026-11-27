export default function Photo({ src, label, alt, className = "", eager = false, children }) {
  return (
    <figure className={`ph ${className}`}>
      {src ? <img src={src} alt={alt || ""} loading={eager ? "eager" : "lazy"} decoding="async" />
        : <div className="slot" role="img" aria-label={`${label} placeholder`}><b>{label}</b><span>Upload in Admin → Settings</span></div>}
      {children}
    </figure>
  );
}
