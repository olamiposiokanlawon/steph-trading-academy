import "../styles/offer.css";
import { pad2 } from "../utils/countdown";
import { naira } from "../utils/format";

/** `eb` is the object returned by useEarlyBird(). Renders nothing when the admin hasn't set a deadline. */
export default function Countdown({ eb, dark = false }) {
  if (!eb.endsAt) return null;
  const date = new Intl.DateTimeFormat("en-NG", { month: "long", day: "numeric", timeZone: "Africa/Lagos" }).format(eb.endsAt);
  const p = eb.parts;
  const cells = [["days", p.days], ["hours", p.hours], ["mins", p.mins], ["secs", p.secs]];
  return (
    <div className={`offer ${dark ? "on-dark" : ""} ${eb.active ? "" : "ended"}`} role="timer" aria-live="off">
      <p className="offer-msg">
        {eb.active ? <>Price goes up to <b>{naira(eb.regularPrice)}</b> on {date}</> : <>The early-bird offer has ended. The price is now <b>{naira(eb.regularPrice)}</b>.</>}
      </p>
      <div className="cd">{cells.map(([label, n]) => <div key={label}><b>{pad2(n)}</b><span>{label}</span></div>)}</div>
    </div>
  );
}
