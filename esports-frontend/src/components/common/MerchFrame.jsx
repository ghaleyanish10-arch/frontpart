import { useState } from "react";
import { ChevronRight, Shirt, Headphones, MousePointer2 } from "lucide-react";
import HudCard from "./HudCard.jsx";

const MERCH_ITEMS = [
  { name: "APEX ARENA JERSEY", price: "$55", icon: Shirt, accent: "#c8ff00" },
  { name: "PRO GAMING HEADSET", price: "$89", icon: Headphones, accent: "#00e5ff" },
  { name: "TEAM MOUSE & PAD", price: "$42", icon: MousePointer2, accent: "#ff3d57" },
];

export default function MerchFrame({ onBrowse }) {
  const [hovered, setHovered] = useState(null);

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <span className="eyebrow">STEAL THE LOOK</span>
          <h2 className="h2" style={{ marginTop: 8 }}>GEAR LIKE THE PROS</h2>
        </div>
        <button className="link-btn" onClick={onBrowse}>
          SHOP ALL <ChevronRight size={14} />
        </button>
      </div>

      <div className="grid grid-3">
        {MERCH_ITEMS.map((item) => (
          <HudCard
            key={item.name}
            className="t-card"
            onMouseEnter={() => setHovered(item.name)}
            onMouseLeave={() => setHovered(null)}
            style={{ cursor: "pointer", transition: "border-color .2s", borderColor: hovered === item.name ? item.accent : undefined }}
          >
            <div className="t-thumb" style={{ height: 180, background: `radial-gradient(200px 120px at 50% 40%, ${item.accent}22, #0a0a0a)` }}>
              <div className="t-thumb-glow" style={{ background: `radial-gradient(140px 90px at 50% 45%, ${item.accent}25, transparent 70%)` }} />
              <item.icon size={48} style={{ color: item.accent, filter: `drop-shadow(0 0 20px ${item.accent}55)` }} />
            </div>
            <div className="t-body">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 className="t-title">{item.name}</h3>
                <span style={{ fontFamily: "var(--heading)", fontWeight: 800, fontSize: 16, color: item.accent }}>{item.price}</span>
              </div>
              <button className="btn btn-outline btn-block btn-sm" onClick={onBrowse}>
                GET THE LOOK
              </button>
            </div>
          </HudCard>
        ))}
      </div>

      {/* Sponsor band */}
      <div style={{ marginTop: 24, padding: "20px 24px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", textAlign: "center" }}>
        <span className="eyebrow">POWERED BY</span>
        <div style={{ display: "flex", justifyContent: "center", gap: 40, flexWrap: "wrap", marginTop: 10 }}>
          {["RED BULL", "LOGITECH", "RAZER", "POWERADE", "OWENERGY"].map((brand) => (
            <span key={brand} style={{ fontFamily: "var(--mono)", fontSize: 14, letterSpacing: ".08em", color: "var(--text-4)", fontWeight: 600 }}>
              {brand}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}