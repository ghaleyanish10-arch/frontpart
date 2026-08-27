export default function Spinner({ size = 24, text = "Loading…" }) {
  return (
    <div className="spinner-wrap" role="status" aria-label={text}>
      <svg className="spinner-svg" width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="var(--border)" strokeWidth="3" />
        <path d="M12 2a10 10 0 0 1 10 10" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {text && <span className="spinner-text eyebrow">{text}</span>}
    </div>
  );
}
