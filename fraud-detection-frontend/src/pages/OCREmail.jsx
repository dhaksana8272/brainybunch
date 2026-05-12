// src/pages/OCREmail.jsx

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useClaim } from "../context/ClaimContext";
import { sendVerificationEmail } from "../services/api";

const DEFAULT_EMAIL = "defaultemail@gmail.com";

const STEPS = [
  { id: 1, label: "Document Upload",     path: "/claim/upload"            },
  { id: 2, label: "OCR & Email",         path: "/claim/ocr-email"         },
  { id: 3, label: "GST Validation",      path: "/claim/gst-validation"    },
  { id: 4, label: "Cost Intelligence",   path: "/claim/cost-intelligence" },
  { id: 5, label: "Tampering Detection", path: "/claim/tampering"         },
  { id: 6, label: "Fraud Score",         path: "/claim/fraud-score"       },
];

export default function OCREmail() {
  const navigate = useNavigate();
  const { claimData, updateMany } = useClaim();

  const [activeTab,    setActiveTab]    = useState("ocr");
  const [emailRunning, setEmailRunning] = useState(false);
  const [emailSent,    setEmailSent]    = useState(false);
  const [emailTo,      setEmailTo]      = useState("");
  const [emailSource,  setEmailSource]  = useState("default"); // "db" | "default" | "manual"
  const [emailError,   setEmailError]   = useState(null);
  const [animateIn,    setAnimateIn]    = useState(false);

  const extracted = claimData.extracted || null;
  const claimId   = claimData.claim_id  || null;
  const entities  = claimData.entities  || [];

  useEffect(() => {
    setTimeout(() => setAnimateIn(true), 100);

    // ── Email pre-fill priority ───────────────────────────────────────────────
    // 1. hospital_email saved in DB (returned via extracted.hospital_email from OCR route)
    // 2. Fallback to DEFAULT_EMAIL so the field is never blank
    //
    // extracted.hospital_email is set by the OCR extractor and stored in
    // claims.hospital_email before this page loads — so if the bill had an
    // email address, it's already in the DB and comes back here via the API.
    const dbEmail = extracted?.hospital_email || "";

    if (dbEmail) {
      setEmailTo(dbEmail);
      setEmailSource("db");
    } else {
      setEmailTo(DEFAULT_EMAIL);
      setEmailSource("default");
    }
  }, [extracted]);

  const sendEmail = async () => {
    if (!claimId) { setEmailError("No claim found. Please go back and upload a document first."); return; }
    if (!emailTo) { setEmailError("Please enter the hospital email address."); return; }
    if (!emailTo.includes("@") || !emailTo.includes(".")) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    setEmailRunning(true);
    setEmailError(null);
    const res = await sendVerificationEmail(claimId, emailTo);
    setEmailRunning(false);

    if (!res.success) { setEmailError(res.error); return; }

    updateMany({ email_status: "Pending", email_deadline: res.deadline });
    setEmailSent(true);
  };

  const handleNext = () => navigate("/claim/gst-validation");

  const avgConf = entities.length
    ? Math.round(entities.reduce((s, e) => s + e.confidence, 0) / entities.length)
    : 0;

  // ── Source badge text + colour ────────────────────────────────────────────
  const sourceBadge = {
    db:      { color: "#34D399", text: "✓ Auto-filled from bill (saved in DB) — edit if needed" },
    default: { color: "#F59E0B", text: "⚠ No email found in bill — using default. Please update before sending." },
    manual:  { color: "#A78BFA", text: "✎ Manually entered" },
  }[emailSource] || { color: "#A78BFA", text: "" };

  return (
    <div style={{
      minHeight: "100vh", background: "#0A0A0F", color: "#E2E8F0",
      fontFamily: "'Inter', sans-serif", display: "flex", flexDirection: "column", overflowY: "auto",
    }}>
      <style>{`
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
      `}</style>

      {/* ── Top Nav ── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 32px", borderBottom: "1px solid rgba(139,92,246,0.15)",
        background: "#0F0F1A", position: "sticky", top: 0, zIndex: 100, flexShrink: 0,
      }}>
        <button onClick={() => navigate("/dashboard")} style={{ background: "transparent", border: "1px solid rgba(139,92,246,0.3)", color: "#A78BFA", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13, fontWeight: 500 }}>← Dashboard</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>Claim<span style={{ color: "#8B5CF6" }}>GuardAI</span></span>
        <span style={{ color: "#6B7280", fontSize: 13 }}>Claim Verification Flow</span>
      </div>

      {/* ── Stepper ── */}
      <div style={{ padding: "18px 32px", background: "#0F0F1A", borderBottom: "1px solid rgba(139,92,246,0.1)", flexShrink: 0, overflowX: "auto", scrollbarWidth: "none" }}>
        <div style={{ display: "flex", alignItems: "center", minWidth: 720, maxWidth: 1000, margin: "0 auto" }}>
          {STEPS.map((step, idx) => {
            const done = step.id < 2, current = step.id === 2;
            return (
              <div key={step.id} style={{ display: "flex", alignItems: "center", flex: idx < STEPS.length - 1 ? 1 : "none" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: done ? "#059669" : current ? "linear-gradient(135deg,#7C3AED,#4F46E5)" : "#1A1A2E", border: current ? "2px solid #8B5CF6" : done ? "2px solid #059669" : "2px solid #2D2D4E", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: done || current ? "#fff" : "#4B5563", boxShadow: current ? "0 0 14px rgba(124,58,237,0.5)" : "none" }}>{done ? "✓" : step.id}</div>
                  <span style={{ fontSize: 10, fontWeight: current ? 600 : 400, color: current ? "#A78BFA" : done ? "#34D399" : "#4B5563", whiteSpace: "nowrap" }}>{step.label}</span>
                </div>
                {idx < STEPS.length - 1 && <div style={{ flex: 1, height: 2, margin: "0 6px", marginBottom: 20, background: done ? "#059669" : "rgba(139,92,246,0.15)" }} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main Content ── */}
      <div style={{ flex: 1, padding: "28px 32px 120px", maxWidth: 1300, width: "100%", margin: "0 auto", boxSizing: "border-box", opacity: animateIn ? 1 : 0, transition: "all 0.5s ease", display: "flex", flexDirection: "column", gap: 20 }}>

        {/* Header + Tabs */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#F1F5F9" }}>OCR & Email Verification</h1>
            <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>
              Step 2 of 6 — Review extracted data and send hospital verification email
              {claimId && <span style={{ color: "#A78BFA", marginLeft: 8 }}>· Claim #{claimId}</span>}
            </p>
          </div>
          <div style={{ display: "flex", gap: 3, background: "#13131F", border: "1px solid rgba(139,92,246,0.15)", borderRadius: 10, padding: 4 }}>
            {[{ key: "ocr", label: "🔍 OCR Results" }, { key: "email", label: "📧 Email Draft" }].map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ padding: "8px 20px", borderRadius: 7, border: "none", background: activeTab === tab.key ? "rgba(139,92,246,0.2)" : "transparent", color: activeTab === tab.key ? "#A78BFA" : "#6B7280", fontSize: 13, fontWeight: activeTab === tab.key ? 700 : 500, cursor: "pointer" }}>{tab.label}</button>
            ))}
          </div>
        </div>

        {/* No claim warning */}
        {!claimId && (
          <div style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 10, padding: "14px 18px", fontSize: 13, color: "#F59E0B" }}>
            ⚠️ No claim found in session. Please go back and upload a document first.
            <button onClick={() => navigate("/claim/upload")} style={{ marginLeft: 12, background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 6, padding: "4px 12px", color: "#F59E0B", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>← Go Back</button>
          </div>
        )}

        {/* ── OCR Tab ── */}
        {activeTab === "ocr" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
              {[
                { label: "Entities Found", value: extracted ? entities.length : "—", color: "#A78BFA" },
                { label: "Avg Confidence", value: extracted ? `${avgConf}%` : "—",   color: "#34D399" },
                { label: "Status",         value: extracted ? "Done" : "Pending",    color: extracted ? "#34D399" : "#F59E0B" },
              ].map((s, i) => (
                <div key={i} style={{ background: "#13131F", border: "1px solid rgba(139,92,246,0.15)", borderRadius: 12, padding: "16px 18px", textAlign: "center" }}>
                  <div style={{ fontSize: 26, fontWeight: 800, color: s.color, marginBottom: 4 }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: "#6B7280" }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ background: "#13131F", border: "1px solid rgba(139,92,246,0.15)", borderRadius: 14, overflow: "hidden" }}>
              <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(139,92,246,0.12)" }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9" }}>Extracted Fields</div>
                <div style={{ fontSize: 11, color: "#6B7280" }}>Data extracted via OCR and saved to database</div>
              </div>
              {extracted ? (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid rgba(139,92,246,0.12)" }}>
                        {["Field", "Extracted Value", "Confidence"].map(h => (
                          <th key={h} style={{ padding: "10px 18px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#6B7280", textTransform: "uppercase" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {entities.map((e, i) => {
                        const cc = e.confidence >= 97 ? "#34D399" : e.confidence >= 92 ? "#F59E0B" : "#EF4444";
                        return (
                          <tr key={i} style={{ borderBottom: "1px solid rgba(139,92,246,0.07)", animation: `fadeIn 0.3s ease ${i * 50}ms both` }}>
                            <td style={{ padding: "12px 18px" }}>
                              <span style={{ fontSize: 12, fontWeight: 600, color: "#A78BFA", background: "rgba(139,92,246,0.12)", borderRadius: 6, padding: "3px 10px" }}>{e.type}</span>
                            </td>
                            <td style={{ padding: "12px 18px", fontSize: 14, fontWeight: 600, color: "#F1F5F9" }}>{e.value}</td>
                            <td style={{ padding: "12px 18px", minWidth: 140 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "hidden" }}>
                                  <div style={{ width: `${e.confidence}%`, height: "100%", background: cc, borderRadius: 3 }} />
                                </div>
                                <span style={{ fontSize: 12, fontWeight: 700, color: cc }}>{e.confidence}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: "52px", textAlign: "center" }}>
                  <div style={{ fontSize: "2rem", opacity: 0.12, marginBottom: 10 }}>📊</div>
                  <div style={{ fontSize: 13, color: "#4B5563" }}>No OCR data found — go back and upload a document</div>
                </div>
              )}
            </div>

            {extracted && (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button onClick={() => setActiveTab("email")} style={{ padding: "10px 24px", borderRadius: 9, background: "linear-gradient(135deg,#7C3AED,#4F46E5)", border: "none", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Draft Email →</button>
              </div>
            )}
          </div>
        )}

        {/* ── Email Tab ── */}
        {activeTab === "email" && (
          <div style={{ display: "flex", gap: 20 }}>
            <div style={{ flex: 1, background: "#13131F", border: "1px solid rgba(139,92,246,0.15)", borderRadius: 14, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(139,92,246,0.12)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9" }}>Verification Email</div>
                  <div style={{ fontSize: 11, color: "#6B7280" }}>Auto-drafted from extracted OCR data</div>
                </div>
                {emailSent && (
                  <span style={{ fontSize: 12, color: "#34D399", background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.25)", borderRadius: 20, padding: "4px 14px", fontWeight: 700 }}>✓ Sent</span>
                )}
              </div>

              {/* To field */}
              <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(139,92,246,0.08)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: 1, minWidth: 52 }}>To</span>
                  <input
                    value={emailTo}
                    onChange={e => { setEmailTo(e.target.value); setEmailSource("manual"); }}
                    disabled={emailSent}
                    placeholder={DEFAULT_EMAIL}
                    style={{
                      flex: 1, background: "#0A0A0F",
                      border: `1px solid ${emailSource === "db" ? "rgba(52,211,153,0.35)" : emailSource === "default" ? "rgba(245,158,11,0.35)" : "rgba(139,92,246,0.2)"}`,
                      borderRadius: 7, padding: "8px 12px",
                      color: "#E2E8F0", fontSize: 13, fontFamily: "inherit", outline: "none",
                      transition: "border-color 0.2s",
                    }}
                  />
                </div>
                {/* Source badge — shows origin of the email address */}
                <div style={{ paddingLeft: 64, fontSize: 11, color: sourceBadge.color }}>
                  {sourceBadge.text}
                </div>
              </div>

              {/* Subject */}
              <div style={{ padding: "12px 18px", borderBottom: "1px solid rgba(139,92,246,0.08)", display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: 1, minWidth: 52 }}>Subject</span>
                <div style={{ flex: 1, fontSize: 13, color: "#E2E8F0" }}>
                  Verification Request — Bill No: {extracted?.bill_number || "—"} | Patient: {extracted?.patient_name || "—"}
                </div>
              </div>

              {/* Body preview */}
              <div style={{ padding: "16px 18px", color: "rgba(255,255,255,0.65)", fontSize: 13, fontFamily: "'Courier New',monospace", lineHeight: 1.8, minHeight: 260, overflowY: "auto" }}>
                {`Dear ${extracted?.hospital_name || "Hospital"} Claims Team,\n\nWe are writing to formally verify the authenticity of the following medical bill:\n\n  Bill Number   : ${extracted?.bill_number || "—"}\n  Patient Name  : ${extracted?.patient_name || "—"}\n  Date          : ${extracted?.date || "—"}\n  Total Amount  : ₹${extracted?.amount || "—"}\n  GST Number    : ${extracted?.gst_number || "—"}\n\nKindly confirm:\n  1. Whether the above bill was issued by your hospital.\n  2. Whether the patient was admitted during the stated period.\n  3. Whether the total amount is accurate.\n\nPlease reply with YES or NO.\n\nRegards,\nClaimGuardAI — Verification Team`}
              </div>

              {emailError && (
                <div style={{ padding: "10px 18px", color: "#EF4444", fontSize: 12, background: "rgba(239,68,68,0.05)", borderTop: "1px solid rgba(239,68,68,0.2)" }}>
                  ⚠️ {emailError}
                </div>
              )}

              <div style={{ padding: "14px 18px", borderTop: "1px solid rgba(139,92,246,0.12)", display: "flex", alignItems: "center", gap: 14 }}>
                {!emailSent ? (
                  <button
                    onClick={sendEmail}
                    disabled={emailRunning || !claimId}
                    style={{ padding: "10px 24px", borderRadius: 9, background: (emailRunning || !claimId) ? "rgba(124,58,237,0.4)" : "linear-gradient(135deg,#7C3AED,#4F46E5)", border: "none", color: "#fff", fontSize: 14, fontWeight: 700, cursor: (emailRunning || !claimId) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8 }}
                  >
                    {emailRunning ? (
                      <><span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} /> Sending…</>
                    ) : "📤 Send Verification Email"}
                  </button>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(52,211,153,0.12)", border: "1.5px solid rgba(52,211,153,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>✓</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#34D399" }}>Email sent successfully</div>
                      <div style={{ fontSize: 11, color: "#6B7280" }}>Awaiting response from {emailTo}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div style={{ flex: "0 0 240px", display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#13131F", border: "1px solid rgba(139,92,246,0.15)", borderRadius: 13, padding: "18px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: 1, marginBottom: 16 }}>Email Status</div>
                {[
                  { label: "Drafted",  done: true      },
                  { label: "Sent",     done: emailSent },
                  { label: "Response", done: false     },
                ].map((s, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: s.done ? "rgba(52,211,153,0.12)" : "rgba(255,255,255,0.03)", border: `1.5px solid ${s.done ? "rgba(52,211,153,0.3)" : "rgba(139,92,246,0.15)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: s.done ? "#34D399" : "#4B5563" }}>{s.done ? "✓" : "○"}</div>
                    <span style={{ fontSize: 13, fontWeight: s.done ? 600 : 400, color: s.done ? "#E2E8F0" : "#6B7280" }}>{s.label}</span>
                  </div>
                ))}
              </div>

              {/* AI Note card — text changes based on email source */}
              <div style={{ background: "rgba(124,58,237,0.07)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 12, padding: "14px 16px" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#A78BFA", marginBottom: 8 }}>🤖 AI Note</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", lineHeight: 1.7 }}>
                  {emailSource === "db"
                    ? "Email was extracted from the bill and saved to the database. Verify it looks correct before sending."
                    : emailSource === "default"
                    ? "No email was found in this bill. The default address is pre-filled — update it to the correct hospital email before sending."
                    : "You've manually updated the email address. Make sure it's the correct hospital contact."}
                </div>
              </div>

              {/* Show the DB-sourced email as a read-only reference when present */}
              {extracted?.hospital_email && emailSource !== "db" && (
                <div style={{ background: "rgba(52,211,153,0.05)", border: "1px solid rgba(52,211,153,0.2)", borderRadius: 10, padding: "12px 14px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#34D399", marginBottom: 6 }}>📋 Bill Email (from DB)</div>
                  <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", wordBreak: "break-all" }}>{extracted.hospital_email}</div>
                  <button
                    onClick={() => { setEmailTo(extracted.hospital_email); setEmailSource("db"); }}
                    style={{ marginTop: 8, fontSize: 11, fontWeight: 600, color: "#34D399", background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.25)", borderRadius: 6, padding: "4px 10px", cursor: "pointer" }}
                  >Use this →</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom Bar ── */}
      <div style={{ position: "sticky", bottom: 0, background: "#0F0F1A", borderTop: "1px solid rgba(139,92,246,0.2)", padding: "14px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", backdropFilter: "blur(12px)", zIndex: 50, flexShrink: 0 }}>
        <span style={{ fontSize: 13, color: "#6B7280" }}>
          {emailSent
            ? <span style={{ color: "#34D399" }}>✓ Email sent — ready for GST validation</span>
            : extracted
            ? "OCR data loaded — send the verification email"
            : "No OCR data — go back and upload a document"}
        </span>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={() => navigate("/claim/gst-validation")} style={{ padding: "10px 24px", background: "transparent", border: "1px solid rgba(139,92,246,0.3)", color: "#6B7280", borderRadius: 8, cursor: "pointer", fontSize: 14 }}>Skip →</button>
          <button onClick={handleNext} style={{ padding: "10px 28px", background: "linear-gradient(135deg,#7C3AED,#4F46E5)", border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Next: GST Validation →</button>
        </div>
      </div>
    </div>
  );
}