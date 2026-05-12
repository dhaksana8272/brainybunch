import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

function useAuthFonts() {
  useEffect(() => {
    const link = document.createElement("link");
    link.href =
      "https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap";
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
      minHeight: "100vh",
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      background: "#0A0814",
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{
        background: "linear-gradient(160deg,#0f0a1e 0%,#112030 100%)",
        display: "flex", flexDirection: "column",
        justifyContent: "center", padding: "60px 56px",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", inset: 0, opacity: 0.04,
          backgroundImage: "linear-gradient(rgba(255,255,255,0.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.5) 1px,transparent 1px)",
          backgroundSize: "36px 36px",
        }} />
        <div style={{
          position: "absolute", width: "380px", height: "380px",
          borderRadius: "50%",
          background: "radial-gradient(circle,rgba(167,139,250,0.18) 0%,transparent 70%)",
          bottom: "-80px", right: "-80px",
          filter: "blur(50px)", pointerEvents: "none",
        }} />
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "60px" }}>
          <div style={{
            width: 40, height: 40, borderRadius: "12px",
            background: "linear-gradient(135deg,#A78BFA,#7C3AED)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "20px", fontWeight: 900, color: "#fff",
            fontFamily: "'DM Sans',sans-serif",
            boxShadow: "0 0 20px rgba(46,134,171,0.5)",
          }}>F</div>
          <span style={{
            fontFamily: "'DM Sans',sans-serif", fontWeight: 800,
            fontSize: "1.3rem", color: "#fff",
          }}>
            Claim<span style={{ color: "#A78BFA" }}>GuardAI</span>
            <span style={{ color: "#C4B5FD", fontSize: "0.6rem", marginLeft: "4px", verticalAlign: "super" }}>AI</span>
          </span>
        </div>
        {side}
        <div style={{
          display: "flex", gap: "32px", marginTop: "64px",
          paddingTop: "32px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
        }}>
          {[
            { val: "6", label: "AI Layers" },
            { val: "60s", label: "Per Claim" },
            { val: "₹45K Cr", label: "Problem Size" },
          ].map((s, i) => (
            <div key={i}>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.4rem", fontWeight: 800, color: "#A78BFA" }}>{s.val}</div>
              <div style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.35)", fontWeight: 500, marginTop: "2px" }}>{s.label}</div>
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
        display: "block", fontSize: "0.8rem", fontWeight: 600,
        color: "rgba(255,255,255,0.55)", letterSpacing: "0.06em",
        textTransform: "uppercase", marginBottom: "8px",
      }}>{label}</label>
      <div style={{ position: "relative" }}>
        {icon && (
          <span style={{
            position: "absolute", left: "14px", top: "50%",
            transform: "translateY(-50%)", fontSize: "1rem",
            opacity: 0.5, pointerEvents: "none",
          }}>{icon}</span>
        )}
        <input
          type={type === "password" ? (showPw ? "text" : "password") : type}
          value={value} onChange={onChange} placeholder={placeholder}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            width: "100%",
            background: focused ? "rgba(46,134,171,0.06)" : "rgba(255,255,255,0.03)",
            border: `1.5px solid ${focused ? "rgba(46,134,171,0.6)" : "rgba(255,255,255,0.09)"}`,
            borderRadius: "10px",
            padding: icon ? "13px 42px 13px 42px" : "13px 16px",
            color: "#fff", fontSize: "0.93rem",
            fontFamily: "'DM Sans',sans-serif",
            outline: "none", transition: "all 0.2s",
            boxSizing: "border-box",
            boxShadow: focused ? "0 0 0 3px rgba(46,134,171,0.1)" : "none",
          }}
        />
        {type === "password" && (
          <button type="button" onClick={() => setShowPw(s => !s)} style={{
            position: "absolute", right: "14px", top: "50%",
            transform: "translateY(-50%)", background: "none",
            border: "none", color: "rgba(255,255,255,0.4)",
            cursor: "pointer", fontSize: "1rem", padding: 0,
          }}>{showPw ? "🙈" : "👁️"}</button>
        )}
      </div>
    </div>
  );
}

function AuthBtn({ onClick, loading, children, variant = "primary" }) {
  return (
    <button onClick={onClick} disabled={loading} style={{
      width: "100%", padding: "14px",
      background: loading ? "rgba(46,134,171,0.4)"
        : variant === "primary" ? "linear-gradient(135deg,#A78BFA,#1a6d8c)"
        : "rgba(255,255,255,0.04)",
      border: variant === "primary" ? "none" : "1.5px solid rgba(255,255,255,0.1)",
      borderRadius: "10px", color: "#fff", fontSize: "0.95rem",
      fontFamily: "'DM Sans',sans-serif", fontWeight: 700,
      cursor: loading ? "not-allowed" : "pointer",
      transition: "all 0.2s", letterSpacing: "0.01em",
      boxShadow: variant === "primary" ? "0 6px 24px rgba(46,134,171,0.3)" : "none",
      marginBottom: "12px",
    }}
      onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = "translateY(-1px)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
    >
      {loading ? "Processing…" : children}
    </button>
  );
}

export function ForgotPasswordPage() {
  useAuthFonts();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSend = () => {
    setError("");
    if (!email) { setError("Please enter your email address."); return; }
    if (!email.includes("@")) { setError("Please enter a valid email."); return; }
    setLoading(true);
    setTimeout(() => { setSent(true); setLoading(false); }, 1200);
  };

  const side = (
    <>
      <h1 style={{
        fontFamily: "'DM Sans',sans-serif", fontSize: "2.2rem",
        fontWeight: 800, color: "#fff", lineHeight: 1.2,
        letterSpacing: "-0.02em", marginBottom: "16px",
      }}>
        Reset your<br />
        <span style={{ color: "#A78BFA" }}>access safely.</span>
      </h1>
      <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.93rem", lineHeight: 1.7, maxWidth: "340px" }}>
        We'll send a secure password reset link to your registered email. Takes less than 30 seconds.
      </p>
      <div style={{
        marginTop: "40px", background: "rgba(46,134,171,0.06)",
        border: "1px solid rgba(46,134,171,0.15)", borderRadius: "12px", padding: "20px",
      }}>
        <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "rgba(255,255,255,0.3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "12px" }}>Security Note</div>
        {["Reset link expires in 15 minutes", "Link is single-use only", "All sessions invalidated on reset"].map((note, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#A78BFA", flexShrink: 0 }} />
            <span style={{ fontSize: "0.83rem", color: "rgba(255,255,255,0.45)" }}>{note}</span>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <AuthShell side={side}>
      <style>{`@keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } } @keyframes popIn { from { transform:scale(0.6); opacity:0; } to { transform:scale(1); opacity:1; } }`}</style>
      <div style={{ animation: "fadeUp 0.5s ease forwards" }}>
        {!sent ? (
          <>
            <div style={{
              width: 56, height: 56, borderRadius: "16px",
              background: "rgba(46,134,171,0.1)", border: "1px solid rgba(46,134,171,0.25)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.6rem", marginBottom: "24px",
            }}>🔑</div>
            <h2 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.8rem", fontWeight: 800, color: "#fff", marginBottom: "6px", letterSpacing: "-0.02em" }}>Forgot password?</h2>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.88rem", marginBottom: "36px" }}>
              Enter your work email — we'll send you a reset link.
            </p>
            <AuthInput label="Work Email" type="email" icon="✉️" value={email}
              onChange={e => setEmail(e.target.value)} placeholder="hr@company.com" />
            {error && (
              <div style={{
                background: "rgba(231,76,60,0.1)", border: "1px solid rgba(231,76,60,0.3)",
                borderRadius: "8px", padding: "10px 14px", fontSize: "0.83rem",
                color: "#e74c3c", marginBottom: "16px",
              }}>⚠️ {error}</div>
            )}
            <AuthBtn onClick={handleSend} loading={loading}>Send Reset Link →</AuthBtn>
            <AuthBtn variant="outline" onClick={() => navigate("/login")}>← Back to Login</AuthBtn>
          </>
        ) : (
          <div style={{ textAlign: "center" }}>
            <div style={{
              width: 72, height: 72, borderRadius: "50%",
              background: "rgba(39,174,96,0.12)", border: "2px solid rgba(39,174,96,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "2rem", margin: "0 auto 24px",
              animation: "popIn 0.4s ease",
            }}>✅</div>
            <h2 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: "1.7rem", fontWeight: 800, color: "#fff", marginBottom: "12px", letterSpacing: "-0.02em" }}>Check your inbox</h2>
            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "12px" }}>We've sent a reset link to</p>
            <div style={{
              background: "rgba(46,134,171,0.08)", border: "1px solid rgba(46,134,171,0.2)",
              borderRadius: "8px", padding: "10px 16px", fontSize: "0.9rem",
              color: "#A78BFA", fontWeight: 600, marginBottom: "32px",
            }}>{email}</div>
            <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.3)", marginBottom: "24px" }}>
              Didn't receive it?{" "}
              <button onClick={() => setSent(false)} style={{
                background: "none", border: "none", color: "#A78BFA",
                cursor: "pointer", fontSize: "0.8rem", fontWeight: 600,
                fontFamily: "'DM Sans',sans-serif",
              }}>Resend</button>
            </p>
            <AuthBtn onClick={() => navigate("/login")}>Back to Login</AuthBtn>
          </div>
        )}
        <p style={{ textAlign: "center", fontSize: "0.85rem", color: "rgba(255,255,255,0.35)", marginTop: "16px" }}>
          Remember it?{" "}
          <Link to="/login" style={{ color: "#A78BFA", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default ForgotPasswordPage;