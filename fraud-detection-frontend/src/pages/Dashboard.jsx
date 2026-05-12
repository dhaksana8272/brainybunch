import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getMe, getMyClaims, logout as apiLogout, getUser, getToken } from "../services/api";

const BASE_URL = "http://localhost:8000";

// ── Theme ─────────────────────────────────────────────────────────────────────
const T = {
  bg:        "#0A0A0F",
  surface:   "#0F0F1A",
  card:      "#13131F",
  cardBorder:"rgba(139,92,246,0.15)",
  sidebar:   "#0D0D18",
  purple:    "#7C3AED",
  purpleL:   "#8B5CF6",
  purpleGlow:"rgba(124,58,237,0.35)",
  text:      "#FFFFFF",
  textMuted: "rgba(255,255,255,0.45)",
  textDim:   "rgba(255,255,255,0.22)",
  green:     "#10B981",
  red:       "#EF4444",
  amber:     "#F59E0B",
};

function useFonts() {
  useEffect(() => {
    if (!document.querySelector("#dm-sans-link")) {
      const link = document.createElement("link");
      link.id   = "dm-sans-link";
      link.href = "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;1,9..40,400&display=swap";
      link.rel  = "stylesheet";
      document.head.appendChild(link);
    }
    document.body.style.cssText = `margin:0;padding:0;background:${T.bg};overflow:hidden;`;
  }, []);
}

const roleLabel = (role) => {
  const map = { hr_manager: "HR Manager", finance: "Finance Team", compliance: "Compliance Officer", admin: "System Admin", hr: "HR Manager" };
  return map[role] || role || "HR User";
};

const initials = (name) => {
  if (!name) return "HR";
  const parts = name.trim().split(" ");
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

// ── Sidebar ───────────────────────────────────────────────────────────────────
// FIX: Sidebar nav buttons now call onNav which sets activeNav AND navigates
function Sidebar({ active, onNav, onLogout, user }) {
  const nav = [
    { key: "dashboard", icon: "⊞", label: "Dashboard" },
    { key: "claims",    icon: "📋", label: "Claims"    },
    { key: "employees", icon: "👥", label: "Employees" },
    { key: "reports",   icon: "📊", label: "Reports"   },
    { key: "settings",  icon: "⚙️", label: "Settings"  },
  ];
  return (
    <aside style={{
      width: 240, minWidth: 240, height: "100vh",
      background: T.sidebar, borderRight: `1px solid ${T.cardBorder}`,
      display: "flex", flexDirection: "column", flexShrink: 0,
      fontFamily: "'DM Sans',sans-serif",
    }}>
      {/* Logo */}
      <div style={{ padding: "26px 22px 22px", borderBottom: `1px solid ${T.cardBorder}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
          <div style={{
            width: 38, height: 38, borderRadius: "10px",
            background: "linear-gradient(135deg,#7C3AED,#4F46E5)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "17px", fontWeight: 900, color: "#fff",
            boxShadow: `0 0 20px ${T.purpleGlow}`,
          }}>C</div>
          <span style={{ fontWeight: 800, fontSize: "1.1rem", color: T.text }}>
            Claim<span style={{ color: T.purpleL }}>GuardAI</span>
            {/* <span style={{ color: T.amber, fontSize: "0.5rem", marginLeft: "3px", verticalAlign: "super" }}>AI</span> */}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "18px 10px" }}>
        {nav.map((item) => {
          const on = active === item.key;
          return (
            <button key={item.key} onClick={() => onNav(item.key)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: "11px",
              padding: "10px 13px", borderRadius: "9px", marginBottom: "3px",
              border: "none",
              borderLeft: on ? `3px solid ${T.purpleL}` : "3px solid transparent",
              background: on ? "rgba(139,92,246,0.12)" : "transparent",
              color: on ? T.purpleL : T.textMuted,
              fontSize: "0.87rem", fontWeight: on ? 700 : 500,
              cursor: "pointer", transition: "all 0.15s", textAlign: "left",
              fontFamily: "'DM Sans',sans-serif",
            }}
              onMouseEnter={e => { if (!on) { e.currentTarget.style.background = "rgba(139,92,246,0.06)"; e.currentTarget.style.color = "rgba(255,255,255,0.8)"; }}}
              onMouseLeave={e => { if (!on) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.textMuted; }}}
            >
              <span style={{ fontSize: "1rem", width: "18px", textAlign: "center" }}>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Profile + Logout */}
      <div style={{ padding: "14px 14px 20px", borderTop: `1px solid ${T.cardBorder}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
            background: "linear-gradient(135deg,#7C3AED,#4F46E5)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "0.72rem", fontWeight: 700, color: "#fff",
            boxShadow: `0 0 12px ${T.purpleGlow}`,
          }}>{initials(user?.name)}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: "0.82rem", fontWeight: 700, color: T.text,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}>
              {user?.name || "—"}
            </div>
            <div style={{
              fontSize: "0.70rem", color: T.textDim,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            }}>
              {user?.email || "—"}
            </div>
          </div>
        </div>

        {(user?.company || user?.role) && (
          <div style={{ marginBottom: "10px", display: "flex", flexWrap: "wrap", gap: 4 }}>
            {user?.company && (
              <span style={{
                fontSize: "0.66rem", fontWeight: 600, color: T.purpleL,
                background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.2)",
                borderRadius: "6px", padding: "2px 7px",
              }}>{user.company}</span>
            )}
            {user?.role && (
              <span style={{
                fontSize: "0.66rem", fontWeight: 600, color: T.amber,
                background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)",
                borderRadius: "6px", padding: "2px 7px",
              }}>{roleLabel(user.role)}</span>
            )}
          </div>
        )}

        <button onClick={onLogout} style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
          padding: "9px", borderRadius: "9px",
          border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.08)",
          color: T.red, fontSize: "0.83rem", fontFamily: "'DM Sans',sans-serif",
          fontWeight: 700, cursor: "pointer", transition: "all 0.15s",
        }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.18)"; e.currentTarget.style.borderColor = "rgba(239,68,68,0.55)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.08)"; e.currentTarget.style.borderColor = "rgba(239,68,68,0.3)"; }}
        >
          <span>⏻</span> Logout
        </button>
      </div>
    </aside>
  );
}

// ── Topbar ────────────────────────────────────────────────────────────────────
function Topbar({ onNewClaim, onStartFlow, onSearch, searchQuery }) {
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <header style={{
      height: "64px", background: T.surface,
      borderBottom: `1px solid ${T.cardBorder}`,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 28px", flexShrink: 0, fontFamily: "'DM Sans',sans-serif",
    }}>
      <div>
        <div style={{ fontSize: "1.05rem", fontWeight: 800, color: T.text, lineHeight: 1.2 }}>HR Dashboard</div>
        <div style={{ fontSize: "0.72rem", color: T.textDim }}>{today}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{
          display: "flex", alignItems: "center", gap: "7px",
          background: "rgba(255,255,255,0.03)", border: `1px solid ${T.cardBorder}`,
          borderRadius: "8px", padding: "7px 13px",
        }}>
          <span style={{ fontSize: "0.82rem", opacity: 0.35 }}>🔍</span>
          <input
            placeholder="Search claims..."
            value={searchQuery}
            onChange={e => onSearch(e.target.value)}
            style={{
              background: "none", border: "none", outline: "none",
              color: "rgba(255,255,255,0.7)", fontSize: "0.82rem",
              fontFamily: "'DM Sans',sans-serif", width: "145px",
            }}
          />
        </div>
        <div style={{
          width: 36, height: 36, borderRadius: "8px",
          background: "rgba(255,255,255,0.03)", border: `1px solid ${T.cardBorder}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", fontSize: "1rem", position: "relative",
        }}>
          🔔
          <span style={{ position: "absolute", top: 7, right: 7, width: 7, height: 7, borderRadius: "50%", background: T.red, border: `1.5px solid ${T.surface}` }} />
        </div>
        <button onClick={onStartFlow} style={{
          display: "flex", alignItems: "center", gap: "7px",
          padding: "9px 18px", borderRadius: "9px",
          background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.35)",
          color: T.amber, fontSize: "0.85rem", fontFamily: "'DM Sans',sans-serif", fontWeight: 700, cursor: "pointer",
          transition: "all 0.15s",
        }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(245,158,11,0.16)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "rgba(245,158,11,0.08)"; e.currentTarget.style.transform = "translateY(0)"; }}
        >▶ Start Verification</button>
        <button onClick={onNewClaim} style={{
          display: "flex", alignItems: "center", gap: "7px",
          padding: "9px 18px", borderRadius: "9px",
          background: "linear-gradient(135deg,#7C3AED,#4F46E5)", border: "none",
          color: "#fff", fontSize: "0.85rem", fontFamily: "'DM Sans',sans-serif", fontWeight: 700, cursor: "pointer",
          boxShadow: `0 4px 18px ${T.purpleGlow}`, transition: "all 0.15s",
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 6px 24px rgba(124,58,237,0.5)"; }}
          onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = `0 4px 18px ${T.purpleGlow}`; }}
        >＋ New Claim</button>
      </div>
    </header>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
// FIX: Added onClick prop so clicking a stat card filters the table
function StatCard({ label, value, sub, icon, color, onClick, isActive }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: T.card,
        border: isActive ? `1px solid ${color}60` : `1px solid ${T.cardBorder}`,
        borderRadius: "14px", padding: "20px",
        transition: "transform 0.15s, box-shadow 0.15s",
        cursor: onClick ? "pointer" : "default",
        fontFamily: "'DM Sans',sans-serif", position: "relative", overflow: "hidden",
        boxShadow: isActive ? `0 0 0 2px ${color}40, 0 8px 32px rgba(0,0,0,0.4)` : "none",
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = `0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px ${color}28`; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = isActive ? `0 0 0 2px ${color}40, 0 8px 32px rgba(0,0,0,0.4)` : "none"; }}
    >
      <div style={{ position: "absolute", top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: `${color}18`, filter: "blur(20px)", pointerEvents: "none" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
        <div style={{ width: 40, height: 40, borderRadius: "10px", background: `${color}15`, border: `1px solid ${color}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.1rem" }}>{icon}</div>
        {isActive && (
          <span style={{ fontSize: "0.6rem", fontWeight: 700, color, background: `${color}18`, border: `1px solid ${color}40`, borderRadius: "5px", padding: "2px 6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Active</span>
        )}
      </div>
      <div style={{ fontSize: "2rem", fontWeight: 800, color: T.text, lineHeight: 1, marginBottom: "5px" }}>{value}</div>
      <div style={{ fontSize: "0.79rem", fontWeight: 600, color: T.textMuted, marginBottom: "3px" }}>{label}</div>
      <div style={{ fontSize: "0.72rem", color, fontWeight: 600 }}>{sub}</div>
    </div>
  );
}

// ── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    approved: { bg: "rgba(16,185,129,0.1)",  color: "#10B981", border: "rgba(16,185,129,0.28)", label: "✓ Approved"      },
    approve:  { bg: "rgba(16,185,129,0.1)",  color: "#10B981", border: "rgba(16,185,129,0.28)", label: "✓ Approved"      },
    flagged:  { bg: "rgba(239,68,68,0.1)",   color: "#EF4444", border: "rgba(239,68,68,0.28)",  label: "⚠ Flagged"       },
    rejected: { bg: "rgba(239,68,68,0.1)",   color: "#EF4444", border: "rgba(239,68,68,0.28)",  label: "✕ Rejected"      },
    reject:   { bg: "rgba(239,68,68,0.1)",   color: "#EF4444", border: "rgba(239,68,68,0.28)",  label: "✕ Rejected"      },
    pending:  { bg: "rgba(245,158,11,0.1)",  color: "#F59E0B", border: "rgba(245,158,11,0.28)", label: "⏳ Pending"      },
    review:   { bg: "rgba(245,158,11,0.1)",  color: "#F59E0B", border: "rgba(245,158,11,0.28)", label: "🔍 Manual Review" },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: "20px", padding: "4px 11px", fontSize: "0.73rem", fontFamily: "'DM Sans',sans-serif", fontWeight: 600, whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

// ── Fraud Bar ─────────────────────────────────────────────────────────────────
function FraudBar({ score }) {
  const color = score >= 70 ? "#EF4444" : score >= 40 ? "#F59E0B" : "#10B981";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <div style={{ flex: 1, height: "5px", background: "rgba(255,255,255,0.06)", borderRadius: "4px", overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", background: `linear-gradient(90deg,${color}88,${color})`, borderRadius: "4px" }} />
      </div>
      <span style={{ fontSize: "0.75rem", fontWeight: 700, color, minWidth: "24px", fontFamily: "'DM Sans',sans-serif" }}>{score}</span>
    </div>
  );
}

// ── Decision buttons config ───────────────────────────────────────────────────
const DECISION_BTNS = [
  { id: "approve", label: "✓ Approve", color: "#34D399", border: "rgba(52,211,153,0.3)",  bg: "rgba(52,211,153,0.08)"  },
  { id: "review",  label: "🔍 Review",  color: "#F59E0B", border: "rgba(245,158,11,0.3)", bg: "rgba(245,158,11,0.08)"  },
  { id: "reject",  label: "✕ Reject",  color: "#EF4444", border: "rgba(239,68,68,0.3)",  bg: "rgba(239,68,68,0.08)"   },
];

// ── Claim Row ─────────────────────────────────────────────────────────────────
function ClaimRow({ claim, onClick, delay, onDecisionMade }) {
  const [vis, setVis]               = useState(false);
  const [submitting, setSubmitting] = useState(null);

  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t); }, [delay]);

  const avatarText = claim.employee_name && claim.employee_name !== "—"
    ? initials(claim.employee_name)
    : claim.filename?.slice(0, 2).toUpperCase() || "CL";

  const hasDecision         = !!claim.decision;
  const showDecisionButtons = !hasDecision && claim.fraud_score > 0;
  const displayStatus       = claim.decision || claim.status;

  // FIX: hospital_pharmacy field takes priority, falls back to hospital
  const hospitalDisplay = claim.hospital_pharmacy || claim.hospital;

  const handleDecision = async (e, dec) => {
    e.stopPropagation();
    setSubmitting(dec);
    try {
      await fetch(`${BASE_URL}/score/${claim.id}/decision`, {
        method:  "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization:  `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ decision: dec }),
      });
      onDecisionMade(claim.id, dec);
    } catch (_) {}
    setSubmitting(null);
  };

  return (
    <tr onClick={() => onClick(claim)} style={{
      opacity: vis ? 1 : 0, transform: vis ? "translateY(0)" : "translateY(8px)",
      transition: "all 0.3s ease", cursor: "pointer",
      borderBottom: `1px solid ${T.cardBorder}`,
    }}
      onMouseEnter={e => e.currentTarget.style.background = "rgba(139,92,246,0.05)"}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
    >
      {/* Employee / File */}
      <td style={{ padding: "13px 18px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
            background: "rgba(139,92,246,0.12)", border: "1.5px solid rgba(139,92,246,0.3)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "0.67rem", fontWeight: 800, color: T.purpleL, fontFamily: "'DM Sans',sans-serif",
          }}>{avatarText}</div>
          <div>
            <div style={{ fontSize: "0.86rem", fontWeight: 700, color: T.text, fontFamily: "'DM Sans',sans-serif" }}>
              {claim.employee_name && claim.employee_name !== "—" ? claim.employee_name : claim.filename || `Claim #${claim.id}`}
            </div>
            <div style={{ fontSize: "0.71rem", color: T.textDim, fontFamily: "'DM Sans',sans-serif" }}>
              {claim.employee_id && claim.employee_id !== "—" ? `${claim.employee_id} · ` : ""}
              {claim.department && claim.department !== "—" ? claim.department : `Claim #${claim.id}`}
            </div>
          </div>
        </div>
      </td>

      {/* Hospital / Pharmacy — FIX: updated label + uses hospital_pharmacy field */}
      <td style={{ padding: "13px 18px" }}>
        <span style={{ fontSize: "0.82rem", color: T.textMuted, fontFamily: "'DM Sans',sans-serif" }}>
          {hospitalDisplay && hospitalDisplay !== "—"
            ? hospitalDisplay
            : <span style={{ color: T.textDim, fontStyle: "italic" }}>Pending OCR</span>}
        </span>
      </td>

      {/* Amount */}
      <td style={{ padding: "13px 18px" }}>
        <span style={{ fontSize: "0.88rem", fontWeight: 700, color: claim.amount && claim.amount !== "—" ? T.text : T.textDim, fontFamily: "'DM Sans',sans-serif" }}>
          {claim.amount || "—"}
        </span>
      </td>

      {/* Date */}
      <td style={{ padding: "13px 18px" }}>
        <span style={{ fontSize: "0.79rem", color: T.textDim, fontFamily: "'DM Sans',sans-serif" }}>{claim.date}</span>
      </td>

      {/* Status badge */}
      <td style={{ padding: "13px 18px" }}>
        <StatusBadge status={displayStatus} />
      </td>

      {/* Fraud score bar */}
      <td style={{ padding: "13px 18px", minWidth: "110px" }}>
        {claim.fraud_score > 0
          ? <FraudBar score={claim.fraud_score} />
          : <span style={{ fontSize: "0.75rem", color: T.textDim, fontStyle: "italic" }}>Not scored</span>}
      </td>

      {/* Action column */}
      <td style={{ padding: "13px 18px", minWidth: showDecisionButtons ? 270 : 120 }}>
        {showDecisionButtons ? (
          <div style={{ display: "flex", gap: 5 }} onClick={e => e.stopPropagation()}>
            {DECISION_BTNS.map(btn => (
              <button
                key={btn.id}
                disabled={!!submitting}
                onClick={e => handleDecision(e, btn.id)}
                style={{
                  padding: "5px 9px", borderRadius: 6, fontSize: "0.71rem", fontWeight: 700,
                  border: `1px solid ${btn.border}`,
                  background: submitting === btn.id ? btn.bg : "transparent",
                  color: btn.color, cursor: submitting ? "not-allowed" : "pointer",
                  fontFamily: "'DM Sans',sans-serif",
                  opacity: submitting && submitting !== btn.id ? 0.4 : 1,
                  transition: "all 0.15s",
                }}
                onMouseEnter={e => { if (!submitting) e.currentTarget.style.background = btn.bg; }}
                onMouseLeave={e => { if (submitting !== btn.id) e.currentTarget.style.background = "transparent"; }}
              >
                {submitting === btn.id ? "…" : btn.label}
              </button>
            ))}
          </div>
        ) : (
          <button onClick={e => { e.stopPropagation(); onClick(claim); }} style={{
            background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.28)",
            borderRadius: "7px", color: T.purpleL, fontSize: "0.75rem",
            fontFamily: "'DM Sans',sans-serif", fontWeight: 600, padding: "5px 12px",
            cursor: "pointer", transition: "all 0.13s",
          }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(139,92,246,0.2)"; e.currentTarget.style.boxShadow = `0 0 12px ${T.purpleGlow}`; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(139,92,246,0.1)"; e.currentTarget.style.boxShadow = "none"; }}
          >View Report</button>
        )}
      </td>
    </tr>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState({ onNewClaim }) {
  return (
    <tr>
      <td colSpan={7} style={{ padding: "60px 20px", textAlign: "center" }}>
        <div style={{ fontSize: "2.5rem", marginBottom: "12px", opacity: 0.2 }}>📋</div>
        <div style={{ fontSize: "0.97rem", fontWeight: 700, color: T.textMuted, marginBottom: "6px", fontFamily: "'DM Sans',sans-serif" }}>No claims yet</div>
        <div style={{ fontSize: "0.82rem", color: T.textDim, marginBottom: "20px", fontFamily: "'DM Sans',sans-serif" }}>Upload a medical bill to start the verification flow</div>
        <button onClick={onNewClaim} style={{
          padding: "10px 24px", borderRadius: "9px",
          background: "linear-gradient(135deg,#7C3AED,#4F46E5)", border: "none",
          color: "#fff", fontSize: "0.87rem", fontFamily: "'DM Sans',sans-serif",
          fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 18px ${T.purpleGlow}`,
        }}>＋ Start First Claim</button>
      </td>
    </tr>
  );
}

// ── Claim Detail Modal ────────────────────────────────────────────────────────
function ClaimModal({ claim, onClose }) {
  useEffect(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  // FIX: Fetch full claim details from DB when modal opens, to get hospital_pharmacy and all fields
  const [detail, setDetail] = useState(claim);
  useEffect(() => {
    if (!claim?.id) return;
    fetch(`${BASE_URL}/claims/${claim.id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setDetail({ ...claim, ...data }); })
      .catch(() => {});
  }, [claim]);

  const sc = detail.fraud_score >= 70 ? "#EF4444" : detail.fraud_score >= 40 ? "#F59E0B" : "#10B981";

  // FIX: hospital_pharmacy field takes priority, falls back to hospital
  const hospitalDisplay = detail.hospital_pharmacy || detail.hospital;

  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, zIndex: 300,
      background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "20px",
    }}>
      <style>{`@keyframes slideUp{from{transform:translateY(28px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
      <div onClick={e => e.stopPropagation()} style={{
        background: T.card, border: `1px solid ${T.cardBorder}`,
        borderRadius: "20px", width: "100%", maxWidth: "520px", padding: "28px",
        animation: "slideUp 0.28s ease",
        boxShadow: `0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(139,92,246,0.1)`,
        fontFamily: "'DM Sans',sans-serif",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "22px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "13px" }}>
            <div style={{
              width: 48, height: 48, borderRadius: "13px",
              background: "rgba(139,92,246,0.12)", border: "1.5px solid rgba(139,92,246,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "0.95rem", fontWeight: 800, color: T.purpleL,
              boxShadow: `0 0 20px ${T.purpleGlow}`,
            }}>{initials(detail.employee_name && detail.employee_name !== "—" ? detail.employee_name : detail.filename)}</div>
            <div>
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: T.text }}>
                {detail.employee_name && detail.employee_name !== "—" ? detail.employee_name : detail.filename || `Claim #${detail.id}`}
              </div>
              <div style={{ fontSize: "0.75rem", color: T.textDim, marginTop: "2px" }}>
                {detail.employee_id && detail.employee_id !== "—" ? `${detail.employee_id} — ` : ""}
                {detail.department && detail.department !== "—" ? detail.department : `Claim #${detail.id}`}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 30, height: 30, borderRadius: "7px", border: `1px solid ${T.cardBorder}`,
            background: "rgba(255,255,255,0.04)", color: T.textMuted,
            cursor: "pointer", fontSize: "0.9rem",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>✕</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
          {[
            { label: "Claim Amount",        value: detail.amount   },
            // FIX: Renamed "Hospital" → "Hospital / Pharmacy", uses hospital_pharmacy field
            { label: "Hospital / Pharmacy", value: hospitalDisplay && hospitalDisplay !== "—" ? hospitalDisplay : "Pending OCR" },
            { label: "Submitted",           value: detail.date     },
            { label: "Status",              value: <StatusBadge status={detail.decision || detail.status} /> },
            { label: "Bill Number",         value: detail.bill_number },
            { label: "GSTIN",               value: detail.gstin    },
            { label: "Diagnosis",           value: detail.diagnosis},
            { label: "Risk Level",          value: detail.risk_level },
          ].map((item, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.02)", border: `1px solid ${T.cardBorder}`,
              borderRadius: "10px", padding: "12px 14px",
            }}>
              <div style={{ fontSize: "0.68rem", color: T.textDim, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "6px" }}>{item.label}</div>
              <div style={{ fontSize: "0.88rem", fontWeight: 700, color: !item.value || item.value === "—" ? T.textDim : T.text }}>{item.value || "—"}</div>
            </div>
          ))}
        </div>

        <div style={{ background: `${sc}0D`, border: `1px solid ${sc}30`, borderRadius: "12px", padding: "16px 18px", marginBottom: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.72rem", color: T.textDim, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>AI Fraud Score</span>
            {detail.fraud_score > 0
              ? <span style={{ fontSize: "1.3rem", fontWeight: 800, color: sc }}>{detail.fraud_score}<span style={{ fontSize: "0.8rem", opacity: 0.5 }}>/100</span></span>
              : <span style={{ fontSize: "0.85rem", color: T.textDim }}>Not yet scored</span>}
          </div>
          <div style={{ height: "7px", background: "rgba(255,255,255,0.05)", borderRadius: "4px", overflow: "hidden" }}>
            <div style={{ width: `${detail.fraud_score || 0}%`, height: "100%", background: `linear-gradient(90deg,${sc}70,${sc})`, borderRadius: "4px" }} />
          </div>
          <p style={{ fontSize: "0.75rem", color: sc, fontWeight: 600, margin: "9px 0 0" }}>
            {detail.fraud_score >= 70 ? "⚠️ High fraud risk — manual review required"
              : detail.fraud_score >= 40 ? "⚡ Moderate risk — verify key documents"
              : detail.fraud_score > 0 ? "✅ Low risk — claim appears legitimate"
              : "🔄 Verification in progress"}
          </p>
        </div>

        <button onClick={onClose} style={{
          width: "100%", padding: "12px",
          background: "rgba(255,255,255,0.03)", border: `1px solid ${T.cardBorder}`,
          borderRadius: "10px", color: T.textMuted, fontSize: "0.88rem",
          fontFamily: "'DM Sans',sans-serif", fontWeight: 600, cursor: "pointer",
          transition: "all 0.13s",
        }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.07)"}
          onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.03)"}
        >Close</button>
      </div>
    </div>
  );
}

// ── Placeholder views for sidebar nav ─────────────────────────────────────────
// FIX: Sidebar nav buttons now render real placeholder sections instead of nothing
function PlaceholderView({ title, icon }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: 14 }}>
      <div style={{ fontSize: "3rem", opacity: 0.15 }}>{icon}</div>
      <div style={{ fontSize: "1.1rem", fontWeight: 800, color: T.textMuted, fontFamily: "'DM Sans',sans-serif" }}>{title}</div>
      <div style={{ fontSize: "0.8rem", color: T.textDim, fontFamily: "'DM Sans',sans-serif" }}>This section is coming soon.</div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  useFonts();
  const navigate = useNavigate();

  const [user,          setUser]          = useState(() => getUser());
  const [claims,        setClaims]        = useState([]);
  const [claimsLoading, setClaimsLoading] = useState(true);
  const [activeNav,     setActiveNav]     = useState("dashboard");
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [filterStatus,  setFilterStatus]  = useState("all");
  const [searchQuery,   setSearchQuery]   = useState("");
  const [mounted,       setMounted]       = useState(false);

  // ── Fetch user + claims ───────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setClaimsLoading(true);
    const [meData, claimsData] = await Promise.all([getMe(), getMyClaims()]);
    if (meData) {
      setUser(meData);
    } else if (!getUser()) {
      navigate("/login");
      return;
    }
    setClaims(claimsData?.claims || []);
    setClaimsLoading(false);
    setTimeout(() => setMounted(true), 60);
  }, [navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Optimistic decision update ────────────────────────────────────────────
  const handleDecisionMade = useCallback((claimId, decision) => {
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      const newStatus = decision === "approve" ? "approved"
                      : decision === "reject"  ? "rejected"
                      : "pending";
      return { ...c, decision, status: newStatus };
    }));
  }, []);

  // ── Stat counts ───────────────────────────────────────────────────────────
  const total    = claims.length;
  const approved = claims.filter(c => c.status === "approved" || c.decision === "approve").length;
  const rejected = claims.filter(c => c.status === "rejected" || c.decision === "reject").length;
  const inReview = claims.filter(c => c.decision === "review").length;
  const flagged  = claims.filter(c => c.status === "flagged").length + rejected + inReview;
  const pending  = claims.filter(c => !c.decision && c.status === "pending").length;

  // FIX: Clicking a stat card sets filterStatus so table reflects the count shown
  const statCards = [
    { label: "Total Claims", value: total,    sub: `${total} submitted`,           icon: "📋", color: "#7C3AED", filterKey: "all"      },
    { label: "Approved",     value: approved, sub: total > 0 ? `${Math.round(approved / total * 100)}% approval rate` : "—", icon: "✅", color: "#10B981", filterKey: "approved" },
    { label: "Flagged",      value: flagged,  sub: flagged > 0 ? "Needs review" : "None flagged",      icon: "🚨", color: "#EF4444", filterKey: "flagged"  },
    { label: "Pending",      value: pending,  sub: pending > 0 ? "In verification" : "All processed",  icon: "⏳", color: "#F59E0B", filterKey: "pending"  },
  ];

  // ── Filter + search ───────────────────────────────────────────────────────
  const displayed = claims.filter(c => {
    let matchStatus = false;
    if (filterStatus === "all") {
      matchStatus = true;
    } else if (filterStatus === "approved") {
      matchStatus = c.status === "approved" || c.decision === "approve";
    } else if (filterStatus === "flagged") {
      matchStatus = c.status === "flagged" || c.decision === "reject" || c.decision === "review";
    } else if (filterStatus === "pending") {
      matchStatus = !c.decision && c.status === "pending";
    } else {
      matchStatus = c.status === filterStatus;
    }

    const q = searchQuery.toLowerCase();
    const matchSearch = !q
      || c.employee_name?.toLowerCase().includes(q)
      || c.employee_id?.toLowerCase().includes(q)
      || c.hospital?.toLowerCase().includes(q)
      || c.hospital_pharmacy?.toLowerCase().includes(q)
      || c.filename?.toLowerCase().includes(q);

    return matchStatus && matchSearch;
  });

  const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  };

  // FIX: Sidebar nav handler — Dashboard stays on this page, others show placeholder
  const handleNav = (key) => {
    setActiveNav(key);
    if (key === "dashboard") {
      // already here, just reset filter
      setFilterStatus("all");
    }
    // employees/reports/settings/claims render their own section below
  };

  return (
    <div style={{ display: "flex", height: "100vh", width: "100%", background: T.bg, fontFamily: "'DM Sans',sans-serif", overflow: "hidden" }}>

      <Sidebar
        active={activeNav}
        onNav={handleNav}
        onLogout={() => apiLogout()}
        user={user}
      />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <Topbar
          onNewClaim={() => navigate("/claim/upload")}
          onStartFlow={() => navigate("/claim/upload")}
          onSearch={setSearchQuery}
          searchQuery={searchQuery}
        />

        {/* FIX: Render different content based on activeNav */}
        {activeNav !== "dashboard" ? (
          <div style={{ flex: 1, display: "flex" }}>
            {activeNav === "claims"    && <PlaceholderView title="Claims Management" icon="📋" />}
            {activeNav === "employees" && <PlaceholderView title="Employees" icon="👥" />}
            {activeNav === "reports"   && <PlaceholderView title="Reports & Analytics" icon="📊" />}
            {activeNav === "settings"  && <PlaceholderView title="Settings" icon="⚙️" />}
          </div>
        ) : (
          <main style={{
            flex: 1, overflowY: "auto", padding: "22px 26px",
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(12px)",
            transition: "opacity 0.4s ease, transform 0.4s ease",
          }}>

            {/* Welcome */}
            <div style={{ marginBottom: "18px" }}>
              <h2 style={{ fontSize: "1.45rem", fontWeight: 800, color: T.text, margin: "0 0 4px", lineHeight: 1.2 }}>
                {greeting()}, {user?.name?.split(" ")[0] || "there"}{" "}
                <span style={{ background: "linear-gradient(135deg,#7C3AED,#8B5CF6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>👋</span>
              </h2>
              <p style={{ fontSize: "0.82rem", color: T.textMuted, margin: 0 }}>
                {user?.company ? `${user.company} — ` : ""}
                {total > 0 ? `${total} claim${total > 1 ? "s" : ""} in your dashboard.` : "No claims yet. Start by uploading a medical bill."}
              </p>
            </div>

            {/* Verification Flow Banner — FIX: Added Cost Intelligence between GST Validation and Tampering */}
            <div style={{
              background: T.card, border: `1px solid ${T.cardBorder}`,
              borderRadius: "12px", padding: "12px 18px", marginBottom: "20px",
              display: "flex", alignItems: "center", overflowX: "auto", scrollbarWidth: "none",
            }}>
              <span style={{ fontSize: "0.68rem", fontWeight: 700, color: T.textDim, textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap", marginRight: "14px", flexShrink: 0 }}>Flow →</span>
              {[
                { label: "Document Upload",   path: "/claim/upload",             icon: "📄", step: 1 },
                { label: "OCR & Email",        path: "/claim/ocr-email",          icon: "📧", step: 2 },
                { label: "GST Validation",     path: "/claim/gst-validation",     icon: "🏷️", step: 3 },
                // FIX: Added Cost Intelligence step (step 4) between GST Validation and Tampering
                { label: "Cost Intelligence",  path: "/claim/cost-intelligence",  icon: "💡", step: 4 },
                { label: "Tampering",          path: "/claim/tampering",          icon: "🔍", step: 5 },
                { label: "Fraud Score",        path: "/claim/fraud-score",        icon: "📊", step: 6 },
              ].map((s, i, arr) => (
                <div key={i} style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                  <button onClick={() => navigate(s.path)} style={{
                    display: "flex", alignItems: "center", gap: "6px",
                    padding: "6px 13px", borderRadius: "7px",
                    background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.18)",
                    color: "rgba(255,255,255,0.55)", fontSize: "0.78rem",
                    fontFamily: "'DM Sans',sans-serif", fontWeight: 600,
                    cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.13s",
                  }}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(139,92,246,0.16)"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "rgba(139,92,246,0.4)"; e.currentTarget.style.boxShadow = `0 0 12px ${T.purpleGlow}`; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(139,92,246,0.06)"; e.currentTarget.style.color = "rgba(255,255,255,0.55)"; e.currentTarget.style.borderColor = "rgba(139,92,246,0.18)"; e.currentTarget.style.boxShadow = "none"; }}
                  >
                    {s.icon}
                    <span style={{ fontSize: "0.6rem", fontWeight: 800, color: T.purpleL, background: "rgba(139,92,246,0.15)", borderRadius: "4px", padding: "1px 4px" }}>{s.step}</span>
                    {s.label}
                  </button>
                  {i < arr.length - 1 && <span style={{ color: T.textDim, fontSize: "0.85rem", margin: "0 4px" }}>›</span>}
                </div>
              ))}
            </div>

            {/* Stat Cards — FIX: Each card is clickable and filters the table */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "14px", marginBottom: "22px" }}>
              {statCards.map((card, i) => (
                <StatCard
                  key={i}
                  {...card}
                  isActive={filterStatus === card.filterKey}
                  onClick={() => setFilterStatus(prev => prev === card.filterKey ? "all" : card.filterKey)}
                />
              ))}
            </div>

            {/* Claims Table */}
            <div style={{ background: T.card, border: `1px solid ${T.cardBorder}`, borderRadius: "14px", overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${T.cardBorder}` }}>
                <div>
                  <div style={{ fontSize: "0.97rem", fontWeight: 800, color: T.text, marginBottom: "1px" }}>
                    Claims {claimsLoading
                      ? <span style={{ fontSize: "0.75rem", color: T.textDim, fontWeight: 400 }}>Loading…</span>
                      : `(${displayed.length})`}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: T.textDim }}>Click any row to view full details</div>
                </div>
                <div style={{ display: "flex", gap: "3px", background: "rgba(255,255,255,0.03)", borderRadius: "9px", padding: "3px", border: `1px solid ${T.cardBorder}` }}>
                  {[
                    { key: "all",      label: "All Claims" },
                    { key: "approved", label: "Approved"   },
                    { key: "pending",  label: "Pending"    },
                    { key: "flagged",  label: "Flagged"    },
                  ].map(f => (
                    <button key={f.key} onClick={() => setFilterStatus(f.key)} style={{
                      padding: "5px 13px", borderRadius: "6px", border: "none",
                      background: filterStatus === f.key ? "rgba(139,92,246,0.2)" : "transparent",
                      color: filterStatus === f.key ? T.purpleL : T.textDim,
                      fontSize: "0.76rem", fontFamily: "'DM Sans',sans-serif",
                      fontWeight: filterStatus === f.key ? 700 : 500, cursor: "pointer", transition: "all 0.13s",
                      boxShadow: filterStatus === f.key ? `0 0 10px ${T.purpleGlow}` : "none",
                    }}>{f.label}</button>
                  ))}
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${T.cardBorder}` }}>
                      {/* FIX: Column header renamed to "Hospital / Pharmacy" */}
                      {["Employee / File", "Hospital / Pharmacy", "Amount", "Date", "Status", "Fraud Score", "Action"].map(h => (
                        <th key={h} style={{
                          padding: "10px 18px", textAlign: "left",
                          fontSize: "0.68rem", fontWeight: 700, color: T.textDim,
                          textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap",
                          fontFamily: "'DM Sans',sans-serif",
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {claimsLoading ? (
                      <tr>
                        <td colSpan={7} style={{ padding: "48px", textAlign: "center" }}>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                            <div style={{ width: 32, height: 32, border: "3px solid rgba(139,92,246,0.2)", borderTopColor: T.purpleL, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                            <span style={{ fontSize: "0.85rem", color: T.textDim, fontFamily: "'DM Sans',sans-serif" }}>Loading claims…</span>
                          </div>
                        </td>
                      </tr>
                    ) : displayed.length === 0 ? (
                      <EmptyState onNewClaim={() => navigate("/claim/upload")} />
                    ) : (
                      displayed.map((claim, i) => (
                        <ClaimRow
                          key={claim.id}
                          claim={claim}
                          onClick={setSelectedClaim}
                          delay={i * 55}
                          onDecisionMade={handleDecisionMade}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ padding: "12px 20px", borderTop: `1px solid ${T.cardBorder}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.74rem", color: T.textDim, fontFamily: "'DM Sans',sans-serif" }}>
                  Showing {displayed.length} of {claims.length} claims
                </span>
                <button onClick={fetchData} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "5px 13px", borderRadius: "7px",
                  background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.18)",
                  color: T.textDim, fontSize: "0.75rem", fontFamily: "'DM Sans',sans-serif",
                  fontWeight: 600, cursor: "pointer", transition: "all 0.13s",
                }}
                  onMouseEnter={e => { e.currentTarget.style.color = T.purpleL; e.currentTarget.style.borderColor = "rgba(139,92,246,0.4)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = T.textDim; e.currentTarget.style.borderColor = "rgba(139,92,246,0.18)"; }}
                >↻ Refresh</button>
              </div>
            </div>

          </main>
        )}
      </div>

      {selectedClaim && <ClaimModal claim={selectedClaim} onClose={() => setSelectedClaim(null)} />}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}