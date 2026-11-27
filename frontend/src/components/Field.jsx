import { useId } from "react";

export default function Field({ label, error, hint, as = "input", children, ...props }) {
  const id = useId();
  const Tag = as;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {as === "select" ? <select id={id} aria-invalid={!!error} {...props}>{children}</select> : <Tag id={id} aria-invalid={!!error} aria-describedby={error ? id + "e" : undefined} {...props} />}
      {hint && <small className="muted">{hint}</small>}
      {error && <small id={id + "e"} className="err">{Array.isArray(error) ? error.join(" ") : error}</small>}
    </div>
  );
}
