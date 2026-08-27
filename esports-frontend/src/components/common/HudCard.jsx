export default function HudCard({ children, className = "", ...rest }) {
  return (
    <div className={`hud-card ${className}`} {...rest}>
      {children}
    </div>
  );
}
