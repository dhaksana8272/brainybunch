import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useClaim } from "../context/ClaimContext";
import { validateGST, verifyGST } from "../services/api";

const STEPS = [
  { id: 1, label: "Document Upload",      path: "/claim/upload" },
  { id: 2, label: "OCR & Email",          path: "/claim/ocr-email" },
  { id: 3, label: "GST Validation",       path: "/claim/gst-validation" },
  { id: 4, label: "Cost Intelligence",    path: "/claim/cost-intelligence" },
  { id: 5, label: "Tampering Detection",  path: "/claim/tampering" },
  { id: 6, label: "Fraud Score",          path: "/claim/fraud-score" },
];

const riskColor   = { Low: "#34D399", Medium: "#F59E0B", High: "#EF4444", Critical: "#DC2626" };
const riskBg      = { Low: "rgba(52,211,153,0.12)", Medium: "rgba(245,158,11,0.12)", High: "rgba(239,68,68,0.12)", Critical: "rgba(220,38,38,0.12)" };

export default function GSTValidation() {
  const navigate  = useNavigate();
  const { claimData, updateMany } = useClaim();
  const claim_id  = claimData.claim_id;

  // ── Phase state ──────────────────────────────────────────────────────────
  const [phase, setPhase]       = useState("idle");   // idle | validating | validated | verifying | done | error
  const [validateData, setValidateData] = useState(null);   // response from /gst/validate
  const [verifyData,   setVerifyData]   = useState(null);   // response from /gst/verify
  const [error,        setError]        = useState(null);

  // HR input
  const [hrValid,     setHrValid]     = useState(null);   // true | false | null
  const [hrNameMatch, setHrNameMatch] = useState(null);

  const [animateIn,   setAnimateIn]   = useState(false);

  // ── On mount: auto-run format validation ────────────────────────────────
  useEffect(() => {
    setTimeout(() => setAnimateIn(true), 80);
    if (claim_id) runValidate();
    // eslint-disable-next-line
  }, []);

  // ── STEP 1: call GET /gst/validate/{claim_id} ───────────────────────────
  async function runValidate() {
    if (!claim_id) {
      setError("No claim ID found in session. Please restart from Document Upload.");
      setPhase("error");
      return;
    }
    setPhase("validating");
    setError(null);
    try {
      const data = await validateGST(claim_id);
      setValidateData(data);
      setPhase("validated");
    } catch (e) {
      setError(e.message || "GST validation failed.");
      setPhase("error");
    }
  }

  // ── STEP 2: HR submits portal verification ──────────────────────────────
  async function runVerify() {
    if (hrValid === null || hrNameMatch === null) {
      setError("Please confirm both fields before submitting.");
      return;
    }
    setError(null);
    setPhase("verifying");
    try {
      const data = await verifyGST(claim_id, hrValid, hrNameMatch);
      setVerifyData(data);
      // Push to context
      updateMany({
        gst_result:      data.gst_result,
        gst_number:      validateData?.gst_number,
        gst_score:       data.gst_score_added,
        gst_explanation: data.explanation,
        fraud_score:     data.cumulative_fraud_score,
        risk_level:      data.risk_level,
      });
      setPhase("done");
    } catch (e) {
      setError(e.message || "Verification submission failed.");
      setPhase("validated"); // revert so user can retry
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  const isLoading  = phase === "validating" || phase === "verifying";
  const isDone     = phase === "done";
  const canVerify  = phase === "validated" && validateData;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0A0A0F",
      color: "#E2E8F0",
      fontFamily: "'Inter', sans-serif",
      display: "flex",
      flexDirection: "column",
      overflowY: "auto",
    }}>

      {/* ── Top Nav ─────────────────────────────────────────────────────── */}
      <nav style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 32px",
        borderBottom: "1px solid rgba(139,92,246,0.15)",
        background: "#0F0F1A",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <button onClick={() => navigate("/dashboard")} style={navBtnStyle}>
          ← Dashboard
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, boxShadow: "0 0 16px rgba(124,58,237,0.4)",
          }}>C</div> */}
          <span style={{ fontWeight: 700, fontSize: 18, letterSpacing: "-0.5px" }}>
            Claim<span style={{ color: "#8B5CF6" }}>GuardAI</span>
          </span>
        </div>
        <span style={{ color: "#6B7280", fontSize: 13 }}>Claim Verification Flow</span>
      </nav>

      {/* ── Stepper ─────────────────────────────────────────────────────── */}
      <div style={{
        padding: "18px 32px",
        background: "#0F0F1A",
        borderBottom: "1px solid rgba(139,92,246,0.1)",
        overflowX: "auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", minWidth: 700, maxWidth: 1000, margin: "0 auto" }}>
          {STEPS.map((step, idx) => {
            const done    = step.id < 3;
            const current = step.id === 3;
            return (
              <div key={step.id} style={{ display: "flex", alignItems: "center", flex: idx < STEPS.length - 1 ? 1 : "none" }}>
                <div onClick={() => navigate(step.path)} style={{ display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer", gap: 5 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: "50%",
                    background: done ? "#059669" : current ? "linear-gradient(135deg,#7C3AED,#4F46E5)" : "#1A1A2E",
                    border: current ? "2px solid #8B5CF6" : done ? "2px solid #059669" : "2px solid #2D2D4E",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: 700,
                    color: done || current ? "#fff" : "#4B5563",
                    boxShadow: current ? "0 0 14px rgba(124,58,237,0.5)" : "none",
                    transition: "all 0.3s",
                  }}>
                    {done ? "✓" : step.id}
                  </div>
                  <span style={{
                    fontSize: 10, fontWeight: current ? 600 : 400,
                    color: current ? "#A78BFA" : done ? "#34D399" : "#4B5563",
                    whiteSpace: "nowrap",
                  }}>{step.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div style={{
                    flex: 1, height: 2, margin: "0 6px", marginBottom: 20,
                    background: done ? "#059669" : "rgba(139,92,246,0.15)",
                  }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main Content ─────────────────────────────────────────────────── */}
      <div style={{
        flex: 1,
        padding: "28px 32px 120px",
        maxWidth: 960, width: "100%", margin: "0 auto",
        boxSizing: "border-box",
        opacity: animateIn ? 1 : 0,
        transform: animateIn ? "translateY(0)" : "translateY(18px)",
        transition: "all 0.45s ease",
      }}>

        {/* Page Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "linear-gradient(135deg,rgba(124,58,237,0.15),rgba(79,70,229,0.15))",
              border: "1px solid rgba(139,92,246,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
            }}>🏷️</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#F1F5F9", letterSpacing: "-0.5px" }}>
                GST Validation
              </h1>
              <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>
                Step 3 of 6 — Format check → Portal verification → Fraud score update
              </p>
            </div>
          </div>
        </div>

        {/* No claim ID warning */}
        {!claim_id && (
          <div style={alertBox("rgba(239,68,68,0.12)", "rgba(239,68,68,0.3)")}>
            ⚠️ No active claim session found. Please go back to{" "}
            <span
              onClick={() => navigate("/claim/upload")}
              style={{ color: "#A78BFA", cursor: "pointer", textDecoration: "underline" }}
            >
              Document Upload
            </span>.
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ ...alertBox("rgba(239,68,68,0.1)", "rgba(239,68,68,0.25)"), marginBottom: 20 }}>
            ❌ {error}
          </div>
        )}

        {/* ── PHASE: Loading ─────────────────────────────────────────────── */}
        {isLoading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 0", gap: 18 }}>
            <div style={{
              width: 52, height: 52,
              border: "3px solid rgba(139,92,246,0.2)",
              borderTopColor: "#7C3AED",
              borderRadius: "50%",
              animation: "spin 0.9s linear infinite",
            }} />
            <div style={{ fontSize: 16, color: "#A78BFA", fontWeight: 500 }}>
              {phase === "validating" ? "Validating GST format from claim…" : "Submitting HR verification…"}
            </div>
            <div style={{ fontSize: 13, color: "#4B5563" }}>Please wait</div>
          </div>
        )}

        {/* ── PHASE: Validated — show result + HR form ───────────────────── */}
        {(phase === "validated" || phase === "done") && validateData && (
          <>
            {/* GST Info Card */}
            <div style={card}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 12, color: "#6B7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>
                    Extracted GSTIN
                  </div>
                  <div style={{ fontFamily: "monospace", fontSize: 20, fontWeight: 700, color: "#A78BFA", letterSpacing: 2 }}>
                    {validateData.gst_number || <span style={{ color: "#EF4444", fontSize: 14 }}>Not found in bill</span>}
                  </div>
                  {validateData.hospital_name && (
                    <div style={{ fontSize: 13, color: "#9CA3AF", marginTop: 4 }}>
                      Hospital: <span style={{ color: "#CBD5E1" }}>{validateData.hospital_name}</span>
                    </div>
                  )}
                </div>
                <div style={{
                  padding: "8px 18px", borderRadius: 20, fontWeight: 700, fontSize: 13,
                  background: validateData.format_valid ? "rgba(52,211,153,0.15)" : "rgba(239,68,68,0.15)",
                  color: validateData.format_valid ? "#34D399" : "#EF4444",
                  border: `1px solid ${validateData.format_valid ? "rgba(52,211,153,0.3)" : "rgba(239,68,68,0.3)"}`,
                }}>
                  {validateData.format_valid ? "✓ Format Valid" : "✗ Format Invalid"}
                </div>
              </div>

              {/* Detail Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                {[
                  { label: "Format Check",   value: validateData.format_valid ? "Passed" : "Failed", color: validateData.format_valid ? "#34D399" : "#EF4444" },
                  { label: "Confidence",     value: `${Math.round((validateData.confidence || 0) * 100)}%`, color: "#A78BFA" },
                  { label: "AI Explanation", value: validateData.explanation },
                  { label: "DB Status",      value: validateData.gst_result, color: validateData.gst_result === "Valid" ? "#34D399" : "#EF4444" },
                ].map((f) => (
                  <div key={f.label} style={infoField}>
                    <div style={{ fontSize: 10, color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>{f.label}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: f.color || "#E2E8F0" }}>{f.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Portal Link */}
            <div style={{
              ...card,
              background: "rgba(79,70,229,0.06)",
              border: "1px solid rgba(79,70,229,0.25)",
              marginTop: 16,
              display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14,
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15, color: "#C4B5FD", marginBottom: 4 }}>
                  🔗 Verify on GST Government Portal
                </div>
                <div style={{ fontSize: 13, color: "#6B7280" }}>
                  Open the official GST portal, search for the GSTIN above, then confirm below.
                </div>
              </div>
              <a
                href="https://www.gst.gov.in/"
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: "10px 22px",
                  background: "linear-gradient(135deg, #4F46E5, #7C3AED)",
                  border: "none", borderRadius: 8,
                  color: "#fff", fontWeight: 600, fontSize: 13,
                  textDecoration: "none", whiteSpace: "nowrap",
                  boxShadow: "0 0 14px rgba(79,70,229,0.35)",
                  display: "inline-block",
                }}
              >
                Open GST Portal ↗
              </a>
            </div>

            {/* HR Confirmation Form */}
            {!isDone && (
              <div style={{ ...card, marginTop: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#F1F5F9", marginBottom: 18 }}>
                  HR Portal Verification
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

                  {/* Q1 */}
                  <div>
                    <div style={{ fontSize: 13, color: "#CBD5E1", marginBottom: 10, fontWeight: 500 }}>
                      1. Is the GSTIN <span style={{ color: "#A78BFA", fontFamily: "monospace" }}>{validateData.gst_number}</span> active and registered on the GST portal?
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      {[{ label: "✓ Yes, Active", val: true }, { label: "✗ No / Not Found", val: false }].map(opt => (
                        <button
                          key={String(opt.val)}
                          onClick={() => setHrValid(opt.val)}
                          style={{
                            padding: "9px 22px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13,
                            border: hrValid === opt.val
                              ? `2px solid ${opt.val ? "#34D399" : "#EF4444"}`
                              : "2px solid rgba(139,92,246,0.2)",
                            background: hrValid === opt.val
                              ? (opt.val ? "rgba(52,211,153,0.12)" : "rgba(239,68,68,0.12)")
                              : "transparent",
                            color: hrValid === opt.val
                              ? (opt.val ? "#34D399" : "#EF4444")
                              : "#6B7280",
                            transition: "all 0.2s",
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Q2 */}
                  <div>
                    <div style={{ fontSize: 13, color: "#CBD5E1", marginBottom: 10, fontWeight: 500 }}>
                      2. Does the registered business name on the portal match the hospital/vendor name on the bill?
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      {[{ label: "✓ Name Matches", val: true }, { label: "✗ Name Mismatch", val: false }].map(opt => (
                        <button
                          key={String(opt.val)}
                          onClick={() => setHrNameMatch(opt.val)}
                          style={{
                            padding: "9px 22px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13,
                            border: hrNameMatch === opt.val
                              ? `2px solid ${opt.val ? "#34D399" : "#EF4444"}`
                              : "2px solid rgba(139,92,246,0.2)",
                            background: hrNameMatch === opt.val
                              ? (opt.val ? "rgba(52,211,153,0.12)" : "rgba(239,68,68,0.12)")
                              : "transparent",
                            color: hrNameMatch === opt.val
                              ? (opt.val ? "#34D399" : "#EF4444")
                              : "#6B7280",
                            transition: "all 0.2s",
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Submit */}
                  <button
                    onClick={runVerify}
                    disabled={hrValid === null || hrNameMatch === null}
                    style={{
                      padding: "12px 28px",
                      background: (hrValid !== null && hrNameMatch !== null)
                        ? "linear-gradient(135deg, #7C3AED, #4F46E5)"
                        : "#1A1A2E",
                      border: "none", borderRadius: 8,
                      color: (hrValid !== null && hrNameMatch !== null) ? "#fff" : "#4B5563",
                      fontWeight: 700, fontSize: 14,
                      cursor: (hrValid !== null && hrNameMatch !== null) ? "pointer" : "not-allowed",
                      boxShadow: (hrValid !== null && hrNameMatch !== null) ? "0 0 18px rgba(124,58,237,0.4)" : "none",
                      alignSelf: "flex-start",
                      transition: "all 0.2s",
                    }}
                  >
                    Submit Verification & Update Fraud Score →
                  </button>
                </div>
              </div>
            )}

            {/* Done Result */}
            {isDone && verifyData && (
              <div style={{ ...card, marginTop: 16, background: "rgba(52,211,153,0.04)", border: "1px solid rgba(52,211,153,0.2)" }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#34D399", marginBottom: 16 }}>
                  ✓ GST Layer Complete — Fraud Score Updated
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 20 }}>
                  {[
                    { label: "GST Score Added",       value: `+${verifyData.gst_score_added}`, color: verifyData.gst_score_added > 0 ? "#EF4444" : "#34D399" },
                    { label: "Cumulative Fraud Score", value: `${verifyData.cumulative_fraud_score}`,   color: verifyData.cumulative_fraud_score > 70 ? "#EF4444" : verifyData.cumulative_fraud_score > 40 ? "#F59E0B" : "#34D399" },
                    { label: "Risk Level",             value: verifyData.risk_level,  color: riskColor[verifyData.risk_level] || "#E2E8F0" },
                    { label: "GST Result",             value: verifyData.gst_result,  color: verifyData.gst_result === "Valid" ? "#34D399" : "#EF4444" },
                  ].map(f => (
                    <div key={f.label} style={infoField}>
                      <div style={{ fontSize: 10, color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>{f.label}</div>
                      <div style={{ fontSize: 20, fontWeight: 700, color: f.color }}>{f.value}</div>
                    </div>
                  ))}
                </div>
                {/* Explanation */}
                <div style={{ fontSize: 13, color: "#6B7280", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.8 }}>Explanation</div>
                <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
                  {(verifyData.explanation || []).map((e, i) => (
                    <li key={i} style={{ fontSize: 13, color: "#CBD5E1", lineHeight: 1.6 }}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* ── PHASE: Error ───────────────────────────────────────────────── */}
        {phase === "error" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 0", gap: 14 }}>
            <div style={{ fontSize: 40 }}>⚠️</div>
            <div style={{ fontSize: 16, color: "#EF4444", fontWeight: 600 }}>GST Validation Failed</div>
            <div style={{ fontSize: 13, color: "#6B7280", textAlign: "center", maxWidth: 400 }}>{error}</div>
            {claim_id && (
              <button onClick={runValidate} style={primaryBtn}>
                Retry
              </button>
            )}
          </div>
        )}

      </div>

      {/* ── Bottom Action Bar ─────────────────────────────────────────────── */}
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        background: "#0F0F1A",
        borderTop: "1px solid rgba(139,92,246,0.2)",
        padding: "14px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        backdropFilter: "blur(10px)",
        zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: isDone ? "#34D399" : phase === "validated" ? "#F59E0B" : "#4B5563",
            boxShadow: isDone ? "0 0 8px rgba(52,211,153,0.6)" : phase === "validated" ? "0 0 8px rgba(245,158,11,0.5)" : "none",
          }} />
          <span style={{ fontSize: 13, color: "#6B7280" }}>
            {isDone
              ? `GST layer done — Fraud score: ${verifyData?.cumulative_fraud_score ?? "—"}`
              : phase === "validated"
              ? "Format validated — awaiting HR confirmation"
              : "Initialising GST validation…"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={() => navigate("/claim/cost-intelligence")} style={skipBtn}>
            Skip →
          </button>
          <button
            onClick={() => navigate("/claim/cost-intelligence")}
            disabled={!isDone}
            style={{
              ...primaryBtn,
              opacity: isDone ? 1 : 0.4,
              cursor: isDone ? "pointer" : "not-allowed",
            }}
          >
            Next: Cost Intelligence →
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
}

// ── Style helpers ────────────────────────────────────────────────────────────
const card = {
  background: "#13131F",
  border: "1px solid rgba(139,92,246,0.18)",
  borderRadius: 14,
  padding: "22px 24px",
  marginBottom: 0,
};

const infoField = {
  background: "#0A0A0F",
  border: "1px solid rgba(139,92,246,0.1)",
  borderRadius: 8,
  padding: "12px 14px",
};

const primaryBtn = {
  padding: "10px 26px",
  background: "linear-gradient(135deg, #7C3AED, #4F46E5)",
  border: "none", borderRadius: 8,
  color: "#fff", fontWeight: 700, fontSize: 14,
  cursor: "pointer",
  boxShadow: "0 0 18px rgba(124,58,237,0.4)",
  transition: "all 0.2s",
};

const skipBtn = {
  padding: "10px 20px",
  background: "transparent",
  border: "1px solid rgba(139,92,246,0.25)",
  color: "#6B7280", borderRadius: 8,
  cursor: "pointer", fontSize: 14, fontWeight: 500,
  transition: "all 0.2s",
};

const navBtnStyle = {
  display: "flex", alignItems: "center", gap: 8,
  background: "transparent", border: "1px solid rgba(139,92,246,0.3)",
  color: "#A78BFA", padding: "8px 14px", borderRadius: 8,
  cursor: "pointer", fontSize: 13, fontWeight: 500,
  transition: "all 0.2s",
};

function alertBox(bg, border) {
  return {
    background: bg, border: `1px solid ${border}`,
    borderRadius: 10, padding: "14px 18px",
    fontSize: 13, color: "#E2E8F0",
    marginBottom: 20, lineHeight: 1.6,
  };
}