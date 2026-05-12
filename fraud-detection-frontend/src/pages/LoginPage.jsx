import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../services/api";

function useAuthFonts() {
  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.background = "#0A0814";
  }, []);
}

function AuthShell({ children, side }) {
  return (
    <div style={{
      minHeight: "100vh", display: "grid",
      gridTemplateColumns: "1fr 1fr",
      background: "#0A0814", fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{
        background: "linear-gradient(160deg,#0f0a1e 0%,#0A0814 100%)",
        display: "flex", flexDirection: "column",
        justifyContent: "center", padding: "60px 56px",
        position: "relative", overflow: "hidden",
        borderRight: "1px solid rgba(167,139,250,0.10)",
      }}>
        <div style={{
          position: "absolute", inset: 0, opacity: 0.05,
          backgroundImage: "linear-gradient(rgba(167,139,250,0.4) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,0.4) 1px,transparent 1px)",
          backgroundSize: "40px 40px",
        }} />
        <div style={{
          position: "absolute", width: "400px", height: "400px", borderRadius: "50%",
          background: "radial-gradient(circle,rgba(124,58,237,0.20) 0%,transparent 70%)",
          bottom: "-100px", right: "-100px", filter: "blur(60px)", pointerEvents: "none",
        }} />
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "60px" }}>
          <div style={{
            width: 40, height: 40, borderRadius: "12px",
            background: "linear-gradient(135deg,#A78BFA,#7C3AED)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "20px", fontWeight: 900, color: "#fff",
            boxShadow: "0 0 20px rgba(167,139,250,0.50)",
          }}>C</div>
          <span style={{ fontFamily: "'DM Sans',sans-serif", fontWeight: 800, fontSize: "1.3rem", color: "#fff" }}>
            Claim<span style={{ color: "#A78BFA" }}>GuardAI</span>
            {/* <span style={{ color: "#C4B5FD", fontSize: "0.6rem", marginLeft: "4px", verticalAlign: "super" }}>AI</span> */}
          </span>
        </div>
        {side}
        <div style={{
          display: "flex", gap: "32px", marginTop: "64px",
          borderTop: "1px solid rgba(167,139,250,0.10)", paddingTop: "32px",
        }}>
          {[{ val: "6", label: "AI Layers" }, { val: "60s", label: "Per Claim" }, { val: "₹45K Cr", label: "Problem Size" }].map((s, i) => (
            <div key={i}>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.4rem", fontWeight: 800, color: "#A78BFA" }}>{s.val}</div>
              <div style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.30)", fontWeight: 500, marginTop: "2px" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{
        display: "flex", flexDirection: "column",
        justifyContent: "center", alignItems: "center",
        padding: "60px 48px", background: "#0A0814",
      }}>
        <div style={{ width: "100%", maxWidth: "400px" }}>{children}</div>
      </div>
    </div>
  );
}

function AuthInput({ label, type = "text", value, onChange, placeholder, icon }) {
  const [focused, setFocused] = useState(false);
  const [showPw, setShowPw] = useState(false);
  return (
    <div style={{ marginBottom: "20px" }}>
      <label style={{
        display: "block", fontSize: "0.78rem", fontWeight: 600,
        color: "rgba(255,255,255,0.45)", letterSpacing: "0.08em",
        textTransform: "uppercase", marginBottom: "8px", fontFamily: "'DM Sans',sans-serif",
      }}>{label}</label>
      <div style={{ position: "relative" }}>
        {icon && <span style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", fontSize: "1rem", opacity: 0.4, pointerEvents: "none" }}>{icon}</span>}
        <input
          type={type === "password" ? (showPw ? "text" : "password") : type}
          value={value} onChange={onChange} placeholder={placeholder}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            width: "100%",
            background: focused ? "rgba(167,139,250,0.06)" : "rgba(255,255,255,0.03)",
            border: `1.5px solid ${focused ? "rgba(167,139,250,0.55)" : "rgba(255,255,255,0.08)"}`,
            borderRadius: "10px", padding: icon ? "13px 42px 13px 42px" : "13px 16px",
            color: "#fff", fontSize: "0.93rem", fontFamily: "'DM Sans',sans-serif",
            outline: "none", transition: "all 0.2s", boxSizing: "border-box",
            boxShadow: focused ? "0 0 0 3px rgba(124,58,237,0.12)" : "none",
          }}
        />
        {type === "password" && (
          <button type="button" onClick={() => setShowPw(s => !s)} style={{
            position: "absolute", right: "14px", top: "50%", transform: "translateY(-50%)",
            background: "none", border: "none", color: "rgba(255,255,255,0.35)", cursor: "pointer", fontSize: "1rem", padding: 0,
          }}>{showPw ? "🔒" : "👁"}</button>
        )}
      </div>
    </div>
  );
}

function AuthBtn({ onClick, loading, children, variant = "primary" }) {
  return (
    <button onClick={onClick} disabled={loading} style={{
      width: "100%", padding: "14px",
      background: loading ? "rgba(124,58,237,0.4)"
        : variant === "primary" ? "linear-gradient(135deg,#A78BFA,#7C3AED)"
        : "rgba(255,255,255,0.04)",
      border: variant === "primary" ? "none" : "1.5px solid rgba(255,255,255,0.10)",
      borderRadius: "10px", color: "#fff", fontSize: "0.95rem",
      fontFamily: "'DM Sans',sans-serif", fontWeight: 700,
      cursor: loading ? "not-allowed" : "pointer", transition: "all 0.2s",
      boxShadow: variant === "primary" ? "0 6px 24px rgba(124,58,237,0.35)" : "none",
      marginBottom: "12px",
      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    }}
      onMouseEnter={e => { if (!loading) { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 10px 28px rgba(124,58,237,0.45)"; }}}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = variant === "primary" ? "0 6px 24px rgba(124,58,237,0.35)" : "none"; }}
    >
      {loading && (
        <span style={{
          width: 14, height: 14,
          border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff",
          borderRadius: "50%", display: "inline-block",
          animation: "spin 0.7s linear infinite",
        }} />
      )}
      {loading ? "Signing in…" : children}
    </button>
  );
}

function Divider({ label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "20px 0" }}>
      <div style={{ flex: 1, height: "1px", background: "rgba(167,139,250,0.10)" }} />
      <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.25)", fontWeight: 500, whiteSpace: "nowrap", fontFamily: "'DM Sans',sans-serif" }}>{label}</span>
      <div style={{ flex: 1, height: "1px", background: "rgba(167,139,250,0.10)" }} />
    </div>
  );
}

export function LoginPage() {
  useAuthFonts();
  const navigate = useNavigate();
  const [form, setForm]       = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  // ── Real API Login ────────────────────────────────────────────────────────
  const handleLogin = async () => {
    setError("");
    if (!form.email || !form.password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    const result = await loginUser(form.email, form.password);
    setLoading(false);

    if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.error);
    }
  };

  // ── Allow Enter key to submit ─────────────────────────────────────────────
  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleLogin();
  };

  const sidecontent = (
    <>
      <h1 style={{
        fontFamily: "'DM Sans',sans-serif", fontSize: "2.2rem", fontWeight: 800,
        color: "#fff", lineHeight: 1.2, letterSpacing: "-0.02em", marginBottom: "16px",
      }}>
        Verify smarter.<br />
        <span style={{ color: "#A78BFA" }}>Fraud stops here.</span>
      </h1>
      <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.93rem", lineHeight: 1.75, maxWidth: "340px", fontFamily: "'DM Sans',sans-serif" }}>
        Sign in to access your HR dashboard and start verifying healthcare reimbursement claims with AI-powered precision.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "32px" }}>
        {["GST Verified", "HSN/SAC Analysis", "Fraud Scoring", "Explainable AI"].map(tag => (
          <span key={tag} style={{
            background: "rgba(167,139,250,0.10)", border: "1px solid rgba(167,139,250,0.22)",
            borderRadius: "100px", padding: "5px 14px",
            fontSize: "0.78rem", color: "rgba(255,255,255,0.55)",
            fontWeight: 600, fontFamily: "'DM Sans',sans-serif",
          }}>{tag}</span>
        ))}
      </div>
    </>
  );

  return (
    <AuthShell side={sidecontent}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes spin   { to { transform: rotate(360deg); } }
        input::placeholder { color: rgba(255,255,255,0.20); }
      `}</style>
      <div style={{ animation: "fadeUp 0.5s ease forwards" }} onKeyDown={handleKeyDown}>
        <h2 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.8rem", fontWeight: 800, color: "#fff", marginBottom: "6px", letterSpacing: "-0.02em" }}>
          Welcome back
        </h2>
        <p style={{ color: "rgba(255,255,255,0.38)", fontSize: "0.90rem", marginBottom: "36px", fontFamily: "'DM Sans',sans-serif" }}>
          Sign in to your ClaimGuardAI dashboard
        </p>

        <AuthInput
          label="Email Address" type="email" icon="✉️"
          value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          placeholder="hr@company.com"
        />
        <AuthInput
          label="Password" type="password" icon="🔒"
          value={form.password}
          onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
          placeholder="Enter your password"
        />

        <div style={{ textAlign: "right", marginBottom: "24px", marginTop: "-8px" }}>
          <Link to="/forgot-password" style={{ fontSize: "0.83rem", color: "#A78BFA", textDecoration: "none", fontWeight: 600 }}>
            Forgot password?
          </Link>
        </div>

        {error && (
          <div style={{
            background: "rgba(231,76,60,0.10)", border: "1px solid rgba(231,76,60,0.28)",
            borderRadius: "8px", padding: "10px 14px", fontSize: "0.85rem",
            color: "#ff7a7a", marginBottom: "16px", fontFamily: "'DM Sans',sans-serif",
          }}>⚠️ {error}</div>
        )}

        <AuthBtn onClick={handleLogin} loading={loading}>Sign In →</AuthBtn>

        <Divider label="New here?" />

        <p style={{ textAlign: "center", fontSize: "0.87rem", color: "rgba(255,255,255,0.30)", fontFamily: "'DM Sans',sans-serif" }}>
          Don't have an account?{" "}
          <Link to="/signup" style={{ color: "#A78BFA", fontWeight: 600, textDecoration: "none" }}>Create one</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default LoginPage;