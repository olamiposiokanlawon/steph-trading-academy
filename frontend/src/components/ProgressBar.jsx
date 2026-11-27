export default function ProgressBar({ value = 0, label }) {
  return <div className="pbar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label || "Progress"}><i style={{ width: `${value}%` }} /></div>;
}
