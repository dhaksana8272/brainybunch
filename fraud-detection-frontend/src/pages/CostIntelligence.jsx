import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useClaim } from "../context/ClaimContext";
import { analyzeCost } from "../services/api";

const STEPS = [
  { id: 1, label: "Document Upload",      path: "/claim/upload" },
  { id: 2, label: "OCR & Email",          path: "/claim/ocr-email" },
  { id: 3, label: "GST Validation",       path: "/claim/gst-validation" },
  { id: 4, label: "Cost Intelligence",    path: "/claim/cost-intelligence" },
  { id: 5, label: "Tampering Detection",  path: "/claim/tampering" },
  { id: 6, label: "Fraud Score",          path: "/claim/fraud-score" },
];

const riskColor = { low: "#34D399", medium: "#F59E0B", high: "#EF4444", critical: "#DC2626", unknown: "#6B7280" };
const riskBg    = { low: "rgba(52,211,153,0.1)", medium: "rgba(245,158,11,0.1)", high: "rgba(239,68,68,0.1)", critical: "rgba(220,38,38,0.1)", unknown: "rgba(107,114,128,0.1)" };

export default function CostIntelligence() {
  const navigate = useNavigate();
  const { claimData, updateMany } = useClaim();
  const claim_id = claimData.claim_id;

  const [phase,     setPhase]     = useState("idle");   // idle | analyzing | done | error
  const [result,    setResult]    = useState(null);
  const [error,     setError]     = useState(null);
  const [animateIn, setAnimateIn] = useState(false);
  const [activeTab, setActiveTab] = useState("summary");

  useEffect(() => {
    setTimeout(() => setAnimateIn(true), 80);
    if (claim_id) runAnalysis();
    // eslint-disable-next-line
  }, []);

  async function runAnalysis() {
    if (!claim_id) {
      setError("No active claim session. Please restart from Document Upload.");
      setPhase("error");
      return;
    }
    setPhase("analyzing");
    setError(null);
    try {
      const data = await analyzeCost(claim_id);
      setResult(data);
      updateMany({
        cost_result:   data.cost_result,
        cost_analysis: data,
        fraud_score:   data.cumulative_fraud_score,
        risk_level:    data.risk_level,
      });
      setPhase("done");
    } catch (e) {
      setError(e.message || "Cost analysis failed.");
      setPhase("error");
    }
  }

  const isDone      = phase === "done";
  const isAnalyzing = phase === "analyzing";
  const risk        = result?.cost_risk || "unknown";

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

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 32px",
        borderBottom: "1px solid rgba(139,92,246,0.15)",
        background: "#0F0F1A",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <button onClick={() => navigate("/dashboard")} style={navBtnStyle}>← Dashboard</button>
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
            const done    = step.id < 4;
            const current = step.id === 4;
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

      {/* ── Main ─────────────────────────────────────────────────────────── */}
      <div style={{
        flex: 1,
        padding: "28px 32px 120px",
        maxWidth: 960, width: "100%", margin: "0 auto",
        boxSizing: "border-box",
        opacity: animateIn ? 1 : 0,
        transform: animateIn ? "translateY(0)" : "translateY(18px)",
        transition: "all 0.45s ease",
      }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "linear-gradient(135deg,rgba(124,58,237,0.15),rgba(79,70,229,0.15))",
              border: "1px solid rgba(139,92,246,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
            }}>💹</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#F1F5F9", letterSpacing: "-0.5px" }}>
                Cost Intelligence
              </h1>
              <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>
                Step 4 of 6 — ML-powered cost anomaly detection on extracted bill items
              </p>
            </div>
          </div>
        </div>

        {/* Previous layer score (from context) */}
        {claimData.fraud_score > 0 && (
          <div style={{
            background: "rgba(139,92,246,0.06)",
            border: "1px solid rgba(139,92,246,0.2)",
            borderRadius: 10, padding: "12px 18px",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginBottom: 20, flexWrap: "wrap", gap: 10,
          }}>
            <span style={{ fontSize: 13, color: "#9CA3AF" }}>
              Fraud score entering this layer (from GST + previous layers):
            </span>
            <span style={{
              fontSize: 18, fontWeight: 700,
              color: claimData.fraud_score > 70 ? "#EF4444" : claimData.fraud_score > 40 ? "#F59E0B" : "#34D399",
            }}>
              {claimData.fraud_score}
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ ...alertBox("rgba(239,68,68,0.1)", "rgba(239,68,68,0.25)"), marginBottom: 20 }}>
            ❌ {error}
          </div>
        )}

        {/* No claim */}
        {!claim_id && (
          <div style={alertBox("rgba(239,68,68,0.12)", "rgba(239,68,68,0.3)")}>
            ⚠️ No active claim session.{" "}
            <span onClick={() => navigate("/claim/upload")} style={{ color: "#A78BFA", cursor: "pointer", textDecoration: "underline" }}>
              Go to Upload
            </span>
          </div>
        )}

        {/* Loading */}
        {isAnalyzing && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 0", gap: 18 }}>
            <div style={{
              width: 52, height: 52,
              border: "3px solid rgba(139,92,246,0.2)",
              borderTopColor: "#7C3AED",
              borderRadius: "50%",
              animation: "spin 0.9s linear infinite",
            }} />
            <div style={{ fontSize: 16, color: "#A78BFA", fontWeight: 500 }}>Running ML cost analysis…</div>
            <div style={{ fontSize: 13, color: "#4B5563" }}>Random Forest model evaluating bill items</div>
          </div>
        )}

        {/* Done */}
        {isDone && result && (
          <>
            {/* Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
              {[
                { label: "Items Analyzed",  value: result.items_analyzed?.length ?? 0, icon: "📋", color: "#60A5FA" },
                { label: "Anomalies Found", value: result.anomaly_count,                icon: "⚠️", color: result.anomaly_count > 0 ? "#EF4444" : "#34D399" },
                { label: "Risk Score",      value: `${result.risk_score}`,              icon: "📊", color: riskColor[risk] },
                { label: "Cost Risk",       value: result.cost_risk?.toUpperCase(),     icon: "🔍", color: riskColor[risk] },
              ].map(card => (
                <div key={card.label} style={{
                  background: "#13131F",
                  border: "1px solid rgba(139,92,246,0.15)",
                  borderRadius: 12, padding: "18px 20px",
                  position: "relative", overflow: "hidden",
                }}>
                  <div style={{
                    position: "absolute", top: -20, right: -20,
                    width: 80, height: 80, borderRadius: "50%",
                    background: `radial-gradient(circle, ${card.color}20, transparent)`,
                  }} />
                  <div style={{ fontSize: 22, marginBottom: 8 }}>{card.icon}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: card.color }}>{card.value}</div>
                  <div style={{ fontSize: 12, color: "#6B7280", marginTop: 4 }}>{card.label}</div>
                </div>
              ))}
            </div>

            {/* Fraud Score Update Banner */}
            <div style={{
              background: result.fraud_score_added > 0 ? "rgba(239,68,68,0.07)" : "rgba(52,211,153,0.07)",
              border: `1px solid ${result.fraud_score_added > 0 ? "rgba(239,68,68,0.25)" : "rgba(52,211,153,0.25)"}`,
              borderRadius: 12, padding: "18px 22px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              flexWrap: "wrap", gap: 14, marginBottom: 20,
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#F1F5F9", marginBottom: 4 }}>
                  Fraud Score Updated
                </div>
                <div style={{ fontSize: 13, color: "#9CA3AF" }}>
                  Cost layer added <span style={{ color: result.fraud_score_added > 0 ? "#EF4444" : "#34D399", fontWeight: 700 }}>+{result.fraud_score_added}</span> points to the fraud score.
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 2 }}>Cumulative Score</div>
                <div style={{
                  fontSize: 32, fontWeight: 800,
                  color: result.cumulative_fraud_score > 70 ? "#EF4444" : result.cumulative_fraud_score > 40 ? "#F59E0B" : "#34D399",
                }}>
                  {result.cumulative_fraud_score}
                </div>
                <div style={{
                  fontSize: 12, fontWeight: 600,
                  color: riskColor[result.risk_level?.toLowerCase()] || "#E2E8F0",
                }}>
                  {result.risk_level} Risk
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 4, borderBottom: "1px solid rgba(139,92,246,0.15)", marginBottom: 20 }}>
              {[
                { id: "summary",  label: "Summary" },
                { id: "items",    label: `Items (${result.cost_analysis?.length ?? 0})` },
                { id: "flags",    label: `Flags (${result.anomaly_count})` },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: "10px 20px",
                    background: "transparent", border: "none",
                    borderBottom: activeTab === tab.id ? "2px solid #7C3AED" : "2px solid transparent",
                    color: activeTab === tab.id ? "#A78BFA" : "#6B7280",
                    fontWeight: activeTab === tab.id ? 600 : 400,
                    fontSize: 14, cursor: "pointer", marginBottom: -1,
                    transition: "all 0.2s",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab: Summary */}
            {activeTab === "summary" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14, animation: "fadeIn 0.3s ease" }}>
                {/* ML Summary */}
                <div style={{
                  background: "#13131F",
                  border: `1px solid ${riskColor[risk]}40`,
                  borderLeft: `4px solid ${riskColor[risk]}`,
                  borderRadius: 12, padding: "20px 22px",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <div style={{
                      padding: "4px 14px", borderRadius: 20, fontSize: 12, fontWeight: 700,
                      background: riskBg[risk], color: riskColor[risk],
                      textTransform: "uppercase", letterSpacing: 0.8,
                    }}>
                      {risk}
                    </div>
                    <span style={{ fontSize: 13, color: "#6B7280" }}>ML Model Verdict</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 15, color: "#CBD5E1", lineHeight: 1.7 }}>{result.summary}</p>
                </div>

                {/* Confidence */}
                <div style={{
                  background: "#13131F",
                  border: "1px solid rgba(139,92,246,0.15)",
                  borderRadius: 12, padding: "18px 22px",
                }}>
                  <div style={{ fontSize: 13, color: "#6B7280", marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.8, fontSize: 11 }}>
                    Model Confidence
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ flex: 1, height: 8, background: "#1A1A2E", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{
                        height: "100%",
                        width: `${result.confidence_score}%`,
                        background: `linear-gradient(90deg, #7C3AED, ${riskColor[risk]})`,
                        borderRadius: 4,
                        transition: "width 1s ease",
                      }} />
                    </div>
                    <span style={{ fontSize: 18, fontWeight: 700, color: "#A78BFA", minWidth: 48 }}>
                      {result.confidence_score}%
                    </span>
                  </div>
                </div>

                {/* Explanation list */}
                {result.explanation?.length > 0 && (
                  <div style={{
                    background: "#13131F",
                    border: "1px solid rgba(239,68,68,0.2)",
                    borderRadius: 12, padding: "18px 22px",
                  }}>
                    <div style={{ fontSize: 11, color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 12 }}>
                      Anomaly Explanations
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
                      {result.explanation.map((e, i) => (
                        <li key={i} style={{ fontSize: 13, color: "#CBD5E1", lineHeight: 1.6 }}>{e}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Items */}
            {activeTab === "items" && (
              <div style={{
                background: "#13131F",
                border: "1px solid rgba(139,92,246,0.15)",
                borderRadius: 14, overflow: "auto",
                animation: "fadeIn 0.3s ease",
              }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(139,92,246,0.15)" }}>
                      {["Item", "Matched To", "Amount (₹)", "Anomaly Score", "Prediction", "Status"].map(h => (
                        <th key={h} style={{
                          padding: "13px 16px", textAlign: "left",
                          fontSize: 11, color: "#6B7280",
                          textTransform: "uppercase", letterSpacing: 0.8, fontWeight: 500,
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(result.cost_analysis || []).map((item, i) => (
                      <tr key={i} style={{
                        borderBottom: "1px solid rgba(139,92,246,0.08)",
                        background: i % 2 === 0 ? "transparent" : "rgba(139,92,246,0.03)",
                      }}>
                        <td style={{ padding: "13px 16px", fontSize: 13, color: "#E2E8F0", maxWidth: 180, wordBreak: "break-word" }}>{item.item}</td>
                        <td style={{ padding: "13px 16px", fontSize: 12, color: "#A78BFA" }}>{item.matched_item || "—"}</td>
                        <td style={{ padding: "13px 16px", fontSize: 14, fontWeight: 600, color: "#F1F5F9" }}>₹{Number(item.billed).toLocaleString()}</td>
                        <td style={{ padding: "13px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 60, height: 6, background: "#1A1A2E", borderRadius: 3, overflow: "hidden" }}>
                              <div style={{
                                height: "100%",
                                width: `${item.anomaly_score}%`,
                                background: item.anomaly_score > 70 ? "#EF4444" : item.anomaly_score > 40 ? "#F59E0B" : "#34D399",
                                borderRadius: 3,
                              }} />
                            </div>
                            <span style={{ fontSize: 12, color: "#9CA3AF" }}>{item.anomaly_score}%</span>
                          </div>
                        </td>
                        <td style={{ padding: "13px 16px", fontSize: 13, color: item.prediction === "anomaly" ? "#EF4444" : item.prediction === "unknown" ? "#6B7280" : "#34D399" }}>
                          {item.prediction}
                        </td>
                        <td style={{ padding: "13px 16px" }}>
                          <span style={{
                            padding: "4px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600,
                            background: item.flag ? "rgba(239,68,68,0.12)" : "rgba(52,211,153,0.12)",
                            color: item.flag ? "#EF4444" : "#34D399",
                            border: `1px solid ${item.flag ? "rgba(239,68,68,0.25)" : "rgba(52,211,153,0.25)"}`,
                          }}>
                            {item.flag ? "⚠ Flagged" : "✓ Normal"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab: Flags */}
            {activeTab === "flags" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, animation: "fadeIn 0.3s ease" }}>
                {result.flags?.length === 0 ? (
                  <div style={{
                    background: "rgba(52,211,153,0.07)",
                    border: "1px solid rgba(52,211,153,0.2)",
                    borderRadius: 12, padding: "28px 22px",
                    textAlign: "center",
                  }}>
                    <div style={{ fontSize: 32, marginBottom: 10 }}>✅</div>
                    <div style={{ fontSize: 16, color: "#34D399", fontWeight: 600 }}>No anomalies flagged</div>
                    <div style={{ fontSize: 13, color: "#6B7280", marginTop: 4 }}>All cost items are within ML-expected ranges.</div>
                  </div>
                ) : (
                  result.flags.map((flag, i) => (
                    <div key={i} style={{
                      background: "#13131F",
                      border: "1px solid rgba(239,68,68,0.25)",
                      borderLeft: "4px solid #EF4444",
                      borderRadius: 12, padding: "16px 20px",
                      display: "flex", alignItems: "flex-start", gap: 12,
                    }}>
                      <span style={{ fontSize: 22, flexShrink: 0 }}>🔴</span>
                      <div>
                        <div style={{ fontSize: 11, color: "#EF4444", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4, fontWeight: 700 }}>ANOMALY</div>
                        <p style={{ margin: 0, fontSize: 13, color: "#CBD5E1", lineHeight: 1.6 }}>{flag}</p>
                      </div>
                    </div>
                  ))
                )}

                {/* Pattern flag warning */}
                {result.pattern_flag && (
                  <div style={{
                    background: "rgba(220,38,38,0.08)",
                    border: "1px solid rgba(220,38,38,0.3)",
                    borderRadius: 12, padding: "18px 20px",
                    display: "flex", alignItems: "center", gap: 14,
                  }}>
                    <span style={{ fontSize: 28 }}>🚨</span>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#DC2626", marginBottom: 4 }}>
                        Pattern Detected — Systematic Overbilling Suspected
                      </div>
                      <div style={{ fontSize: 13, color: "#9CA3AF" }}>
                        Multiple anomalies detected in a single claim indicates possible systematic fraud. Escalate for manual audit.
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Error state */}
        {phase === "error" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 0", gap: 14 }}>
            <div style={{ fontSize: 40 }}>⚠️</div>
            <div style={{ fontSize: 16, color: "#EF4444", fontWeight: 600 }}>Cost Analysis Failed</div>
            <div style={{ fontSize: 13, color: "#6B7280", textAlign: "center", maxWidth: 400 }}>{error}</div>
            {claim_id && (
              <button onClick={runAnalysis} style={primaryBtn}>Retry</button>
            )}
          </div>
        )}
      </div>

      {/* ── Bottom Bar ───────────────────────────────────────────────────── */}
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
            background: isDone ? riskColor[risk] : "#4B5563",
            boxShadow: isDone ? `0 0 8px ${riskColor[risk]}80` : "none",
          }} />
          <span style={{ fontSize: 13, color: "#6B7280" }}>
            {isDone
              ? `Cost layer done — ${result.anomaly_count} anomalies, score: ${result.cumulative_fraud_score}`
              : isAnalyzing ? "Analysing…" : "Cost analysis pending"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={() => navigate("/claim/tampering")} style={skipBtn}>
            Skip →
          </button>
          <button
            onClick={() => navigate("/claim/tampering")}
            disabled={!isDone}
            style={{
              ...primaryBtn,
              opacity: isDone ? 1 : 0.4,
              cursor: isDone ? "pointer" : "not-allowed",
            }}
          >
            Next: Tampering Detection →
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

// ── Shared styles ────────────────────────────────────────────────────────────
const navBtnStyle = {
  display: "flex", alignItems: "center", gap: 8,
  background: "transparent", border: "1px solid rgba(139,92,246,0.3)",
  color: "#A78BFA", padding: "8px 14px", borderRadius: 8,
  cursor: "pointer", fontSize: 13, fontWeight: 500,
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
};

function alertBox(bg, border) {
  return {
    background: bg, border: `1px solid ${border}`,
    borderRadius: 10, padding: "14px 18px",
    fontSize: 13, color: "#E2E8F0",
    marginBottom: 20, lineHeight: 1.6,
  };
}