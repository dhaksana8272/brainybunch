import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../services/api";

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

const PASSWORD_RULES = [
  { id: "length",   label: "At least 8 characters",        test: (pw) => pw.length >= 8 },
  { id: "upper",    label: "At least 1 uppercase letter",   test: (pw) => /[A-Z]/.test(pw) },
  { id: "lower",    label: "At least 1 lowercase letter",   test: (pw) => /[a-z]/.test(pw) },
  { id: "digit",    label: "At least 1 number",             test: (pw) => /[0-9]/.test(pw) },
  { id: "special",  label: "At least 1 special character",  test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

function validatePassword(pw) {
  const failed = PASSWORD_RULES.filter(r => !r.test(pw));
  if (failed.length === 0) return null;
  return failed.map(r => r.label).join(", ");
}

function getStrength(pw) {
  if (!pw) return 0;
  return PASSWORD_RULES.filter(r => r.test(pw)).length;
}

const STRENGTH_COLOR = ["#6B7280", "#EF4444", "#F59E0B", "#F59E0B", "#A78BFA", "#34D399"];
const STRENGTH_LABEL = ["", "Very Weak", "Weak", "Fair", "Strong", "Very Strong"];

function AuthShell({ children, side }) {
  return (
    <div style={{
      minHeight: "100vh", display: "grid", gridTemplateColumns: "1fr 1fr",
      background: "#0A0814", fontFamily: "'DM Sans', sans-serif",
    }}>
      {/* Left Panel */}
      <div style={{
        background: "linear-gradient(160deg,#0f0a1e 0%,#0A0814 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",           /* horizontally centre everything */
        padding: "0 48px",
        position: "relative",
        overflow: "hidden",
        borderRight: "1px solid rgba(167,139,250,0.10)",
        minHeight: "100vh",
        boxSizing: "border-box",
      }}>
        {/* Grid texture */}
        <div style={{ position: "absolute", inset: 0, opacity: 0.05, backgroundImage: "linear-gradient(rgba(167,139,250,0.4) 1px,transparent 1px),linear-gradient(90deg,rgba(167,139,250,0.4) 1px,transparent 1px)", backgroundSize: "40px 40px", pointerEvents: "none" }} />
        {/* Glow orb */}
        <div style={{ position: "absolute", width: "400px", height: "400px", borderRadius: "50%", background: "radial-gradient(circle,rgba(196,181,253,0.14) 0%,transparent 70%)", bottom: "-100px", right: "-100px", filter: "blur(60px)", pointerEvents: "none" }} />

        {/* Inner content box — constrained width */}
        <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: "340px", display: "flex", flexDirection: "column", minHeight: "100vh", paddingTop: "40px", paddingBottom: "40px", boxSizing: "border-box" }}>

          {/* Logo — always visible at top */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "0", flexShrink: 0 }}>
            <div style={{ width: 40, height: 40, borderRadius: "12px", background: "linear-gradient(135deg,#A78BFA,#7C3AED)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", fontWeight: 900, color: "#fff", boxShadow: "0 0 20px rgba(167,139,250,0.50)", flexShrink: 0 }}>C</div>
            <span style={{ fontWeight: 800, fontSize: "1.3rem", color: "#fff" }}>
              Claim<span style={{ color: "#A78BFA" }}>GuardAI</span>
            </span>
          </div>

          {/* Hero copy + feature list — flex-grow to push stats to bottom */}
          <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
            <div style={{ width: "100%" }}>{side}</div>
          </div>

          {/* Stats strip — pinned to bottom */}
          <div style={{ display: "flex", gap: "0", borderTop: "1px solid rgba(167,139,250,0.10)", paddingTop: "24px", flexShrink: 0 }}>
            {[{ val: "6", label: "AI Layers" }, { val: "60s", label: "Per Claim" }, { val: "₹45K Cr", label: "Problem Size" }].map((s, i) => (
              <div key={i} style={{ flex: 1, paddingRight: i < 2 ? "16px" : 0, borderRight: i < 2 ? "1px solid rgba(167,139,250,0.10)" : "none", paddingLeft: i > 0 ? "16px" : 0 }}>
                <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#C4B5FD" }}>{s.val}</div>
                <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.30)", fontWeight: 500, marginTop: "3px" }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "48px 40px", background: "#0A0814", overflowY: "auto", minHeight: "100vh", boxSizing: "border-box" }}>
        <div style={{ width: "100%", maxWidth: "400px" }}>{children}</div>
      </div>
    </div>
  );
}

function AuthInput({ label, type = "text", value, onChange, placeholder, icon }) {
  const [focused, setFocused] = useState(false);
  const [showPw, setShowPw] = useState(false);
  return (
    <div style={{ marginBottom: "16px" }}>
      <label style={{ display: "block", fontSize: "0.76rem", fontWeight: 600, color: "rgba(255,255,255,0.45)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "7px" }}>{label}</label>
      <div style={{ position: "relative" }}>
        {icon && <span style={{ position: "absolute", left: "13px", top: "50%", transform: "translateY(-50%)", fontSize: "0.95rem", opacity: 0.4, pointerEvents: "none" }}>{icon}</span>}
        <input
          type={type === "password" ? (showPw ? "text" : "password") : type}
          value={value} onChange={onChange} placeholder={placeholder}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            width: "100%", background: focused ? "rgba(167,139,250,0.06)" : "rgba(255,255,255,0.03)",
            border: `1.5px solid ${focused ? "rgba(167,139,250,0.55)" : "rgba(255,255,255,0.08)"}`,
            borderRadius: "10px", padding: icon ? "12px 42px 12px 40px" : "12px 16px",
            color: "#fff", fontSize: "0.91rem", fontFamily: "'DM Sans',sans-serif",
            outline: "none", transition: "all 0.2s", boxSizing: "border-box",
            boxShadow: focused ? "0 0 0 3px rgba(124,58,237,0.12)" : "none",
          }}
        />
        {type === "password" && (
          <button type="button" onClick={() => setShowPw(s => !s)} style={{ position: "absolute", right: "13px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "rgba(255,255,255,0.35)", cursor: "pointer", fontSize: "0.95rem", padding: 0 }}>
            {showPw ? "🔒" : "👁"}
          </button>
        )}
      </div>
    </div>
  );
}

function AuthBtn({ onClick, loading, children, variant = "primary", disabled }) {
  return (
    <button
      onClick={onClick} disabled={loading || disabled}
      style={{
        width: "100%", padding: "13px",
        background: (loading || disabled) ? "rgba(124,58,237,0.35)" : variant === "primary" ? "linear-gradient(135deg,#A78BFA,#7C3AED)" : "rgba(255,255,255,0.04)",
        border: variant === "primary" ? "none" : "1.5px solid rgba(255,255,255,0.10)",
        borderRadius: "10px", color: "#fff", fontSize: "0.93rem",
        fontFamily: "'DM Sans',sans-serif", fontWeight: 700,
        cursor: (loading || disabled) ? "not-allowed" : "pointer",
        transition: "all 0.2s",
        boxShadow: variant === "primary" && !loading ? "0 6px 24px rgba(124,58,237,0.35)" : "none",
        marginBottom: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}
      onMouseEnter={e => { if (!loading && !disabled) e.currentTarget.style.transform = "translateY(-1px)"; }}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
    >
      {loading && <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />}
      {loading ? "Creating account…" : children}
    </button>
  );
}

function PasswordChecklist({ password }) {
  if (!password) return null;
  return (
    <div style={{
      background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: "10px", padding: "12px 14px", marginBottom: "14px", marginTop: "-8px",
    }}>
      <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.35)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "8px" }}>
        Password Requirements
      </div>
      {PASSWORD_RULES.map(rule => {
        const passed = rule.test(password);
        return (
          <div key={rule.id} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "5px" }}>
            <span style={{ fontSize: "0.8rem", color: passed ? "#34D399" : "#EF4444", flexShrink: 0, width: 16, textAlign: "center" }}>
              {passed ? "✓" : "✗"}
            </span>
            <span style={{ fontSize: "0.78rem", color: passed ? "rgba(52,211,153,0.85)" : "rgba(255,255,255,0.35)", transition: "color 0.2s" }}>
              {rule.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function SignupPage() {
  useAuthFonts();
  const navigate = useNavigate();
  const [step,    setStep]    = useState(1);
  const [form,    setForm]    = useState({ name: "", company: "", email: "", role: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState(false);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const handleNext = () => {
    setError("");
    if (!form.name.trim())          { setError("Full name is required.");               return; }
    if (!form.company.trim())       { setError("Company name is required.");             return; }
    if (!form.email.includes("@")) { setError("Please enter a valid email address.");   return; }
    if (!form.role)                 { setError("Please select your role.");              return; }
    setStep(2);
  };

  const handleSignup = async () => {
    setError("");
    if (!form.password) { setError("Please enter a password."); return; }
    const pwError = validatePassword(form.password);
    if (pwError) { setError(`Password must include: ${pwError}.`); return; }
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }

    setLoading(true);
    try {
      const result = await registerUser({
        name:     form.name.trim(),
        email:    form.email.trim().toLowerCase(),
        password: form.password,
        company:  form.company.trim(),
        role:     form.role,
      });
      if (!result.success) { setError(result.error || "Registration failed. Please try again."); return; }
      setSuccess(true);
      setTimeout(() => navigate("/dashboard"), 1200);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const strength       = getStrength(form.password);
  const allRulesPassed = PASSWORD_RULES.every(r => r.test(form.password));

  const side = (
    <>
      <h1 style={{ fontSize: "1.95rem", fontWeight: 800, color: "#fff", lineHeight: 1.25, letterSpacing: "-0.02em", marginBottom: "12px", marginTop: 0 }}>
        Intelligent Reimbursements<br />
        <span style={{ color: "#C4B5FD" }}>Start Here.</span>
      </h1>
      <p style={{ color: "rgba(255,255,255,0.42)", fontSize: "0.88rem", lineHeight: 1.75, marginBottom: "28px", marginTop: 0 }}>
        A purpose-built verification platform that ensures every reimbursement is legitimate before it is approved.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {[
          { icon: "✅", text: "Free 30-day trial — no card required." },
          { icon: "⚡", text: "Set up in under 5 minutes." },
          { icon: "🔒", text: "SOC 2–compliant data handling." },
          { icon: "🇮🇳", text: "Built for India: GST + HSN/SAC verification." },
        ].map((item, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "0.9rem", flexShrink: 0, width: "20px", textAlign: "center" }}>{item.icon}</span>
            <span style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.50)", lineHeight: 1.4 }}>{item.text}</span>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <AuthShell side={side}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes popIn  { from { transform:scale(0.7); opacity:0; } to { transform:scale(1); opacity:1; } }
        input::placeholder { color: rgba(255,255,255,0.18); }
        select option { background: #0f0a1e; color: #fff; }
      `}</style>

      <div style={{ animation: "fadeUp 0.5s ease forwards" }}>
        {success ? (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(52,211,153,0.12)", border: "2px solid rgba(52,211,153,0.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", margin: "0 auto 20px", animation: "popIn 0.4s ease" }}>✅</div>
            <h2 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#fff", marginBottom: 8 }}>Account Created!</h2>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.88rem", lineHeight: 1.6 }}>Welcome to ClaimGuardAI.<br />Redirecting to your dashboard…</p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "28px" }}>
              <div style={{ flex: 1, height: "3px", borderRadius: "2px", background: "linear-gradient(90deg,#A78BFA,#7C3AED)" }} />
              <div style={{ flex: 1, height: "3px", borderRadius: "2px", background: step === 2 ? "linear-gradient(90deg,#A78BFA,#7C3AED)" : "rgba(255,255,255,0.08)", transition: "background 0.4s" }} />
              <span style={{ fontSize: "0.73rem", color: "rgba(255,255,255,0.28)", whiteSpace: "nowrap", fontWeight: 600 }}>Step {step} of 2</span>
            </div>

            <h2 style={{ fontSize: "1.7rem", fontWeight: 800, color: "#fff", marginBottom: "4px", letterSpacing: "-0.02em" }}>
              {step === 1 ? "Create your account" : "Set your password"}
            </h2>
            <p style={{ color: "rgba(255,255,255,0.36)", fontSize: "0.87rem", marginBottom: "24px" }}>
              {step === 1 ? "Tell us about you and your company" : "Must include uppercase, lowercase, number & special character"}
            </p>

            {step === 1 && (
              <>
                <AuthInput label="Full Name"     icon="👤" value={form.name}    onChange={set("name")}    placeholder="Ravi Kumar" />
                <AuthInput label="Company Name"  icon="🏢" value={form.company} onChange={set("company")} placeholder="Infosys, TCS, Your Startup…" />
                <AuthInput label="Work Email" type="email" icon="✉️" value={form.email} onChange={set("email")} placeholder="you@company.com" />

                <div style={{ marginBottom: "16px" }}>
                  <label style={{ display: "block", fontSize: "0.76rem", fontWeight: 600, color: "rgba(255,255,255,0.45)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "7px" }}>Your Role</label>
                  <select value={form.role} onChange={set("role")} style={{ width: "100%", background: "rgba(255,255,255,0.03)", border: "1.5px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "12px 40px 12px 16px", color: form.role ? "#fff" : "rgba(255,255,255,0.22)", fontSize: "0.91rem", fontFamily: "'DM Sans',sans-serif", outline: "none", cursor: "pointer", boxSizing: "border-box", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='rgba(167,139,250,0.5)' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 14px center" }}>
                    <option value="" disabled>Select your role</option>
                    <option value="hr_manager">HR Manager</option>
                    <option value="finance">Finance Team</option>
                    <option value="compliance">Compliance Officer</option>
                    <option value="admin">System Admin</option>
                  </select>
                </div>

                {error && <div style={{ background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.28)", borderRadius: "8px", padding: "10px 14px", fontSize: "0.83rem", color: "#ff7a7a", marginBottom: "14px" }}>⚠️ {error}</div>}
                <AuthBtn onClick={handleNext}>Continue →</AuthBtn>
              </>
            )}

            {step === 2 && (
              <>
                <div style={{ background: "rgba(167,139,250,0.07)", border: "1px solid rgba(167,139,250,0.18)", borderRadius: "10px", padding: "12px 16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#A78BFA,#7C3AED)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                    {form.name.charAt(0).toUpperCase() || "U"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "0.88rem", color: "#fff", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{form.name}</div>
                    <div style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.38)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{form.email} · {form.company}</div>
                  </div>
                  <button onClick={() => { setStep(1); setError(""); }} style={{ background: "none", border: "none", color: "#A78BFA", fontSize: "0.76rem", fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>Edit</button>
                </div>

                <AuthInput label="Password" type="password" icon="🔒" value={form.password} onChange={set("password")} placeholder="Min. 8 chars, mixed types" />

                {form.password.length > 0 && (
                  <div style={{ marginBottom: "10px", marginTop: "-8px" }}>
                    <div style={{ display: "flex", gap: "4px", marginBottom: "4px" }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} style={{ flex: 1, height: "3px", borderRadius: "2px", background: i <= strength ? STRENGTH_COLOR[strength] : "rgba(255,255,255,0.08)", transition: "background 0.3s" }} />
                      ))}
                    </div>
                    <span style={{ fontSize: "0.73rem", color: strength > 0 ? STRENGTH_COLOR[strength] : "rgba(255,255,255,0.28)" }}>
                      {STRENGTH_LABEL[strength] || "Enter a password"}
                    </span>
                  </div>
                )}

                <PasswordChecklist password={form.password} />

                <AuthInput label="Confirm Password" type="password" icon="🔒" value={form.confirm} onChange={set("confirm")} placeholder="Re-enter your password" />

                {form.confirm.length > 0 && (
                  <div style={{ marginBottom: "12px", marginTop: "-8px", fontSize: "0.76rem", color: form.password === form.confirm ? "#34D399" : "#ff7a7a" }}>
                    {form.password === form.confirm ? "✅ Passwords match" : "❌ Passwords do not match"}
                  </div>
                )}

                {error && <div style={{ background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.28)", borderRadius: "8px", padding: "10px 14px", fontSize: "0.83rem", color: "#ff7a7a", marginBottom: "14px" }}>⚠️ {error}</div>}

                <AuthBtn onClick={handleSignup} loading={loading} disabled={!allRulesPassed || form.password !== form.confirm || !form.confirm}>
                  Create Account →
                </AuthBtn>
                <AuthBtn variant="outline" onClick={() => { setStep(1); setError(""); }} disabled={loading}>← Back</AuthBtn>
              </>
            )}

            <p style={{ textAlign: "center", fontSize: "0.85rem", color: "rgba(255,255,255,0.28)", marginTop: "8px" }}>
              Already have an account?{" "}
              <Link to="/login" style={{ color: "#A78BFA", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
            </p>
            <p style={{ textAlign: "center", fontSize: "0.73rem", color: "rgba(255,255,255,0.16)", marginTop: "12px", lineHeight: 1.6 }}>
              By creating an account you agree to our Terms of Service and Privacy Policy.
            </p>
          </>
        )}
      </div>
    </AuthShell>
  );
}

export default SignupPage;