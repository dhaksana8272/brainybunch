// src/pages/TamperingDetection.jsx

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useClaim } from "../context/ClaimContext";
import { getToken } from "../services/api";

const BASE_URL = "http://localhost:8000";

const STEPS = [
  { id: 1, label: "Document Upload",     path: "/claim/upload"          },
  { id: 2, label: "OCR & Email",         path: "/claim/ocr-email"       },
  { id: 3, label: "GST Validation",      path: "/claim/gst-validation"  },
  { id: 4, label: "Cost Intelligence",   path: "/claim/cost-intelligence"},
  { id: 5, label: "Tampering Detection", path: "/claim/tampering"       },
  { id: 6, label: "Fraud Score",         path: "/claim/fraud-score"     },
];

const CHECK_META = [
  { id: "metadata",   label: "Metadata Integrity",   icon: "🗂️" },
  { id: "font",       label: "Font Consistency",      icon: "🔤" },
  { id: "pixel",      label: "Pixel-Level Analysis",  icon: "🔬" },
  { id: "signature",  label: "Digital Signature",     icon: "✍️" },
  { id: "ela",        label: "Error Level Analysis",  icon: "🌡️" },
  { id: "hash",       label: "Hash Verification",     icon: "🔐" },
  { id: "duplicate",  label: "Duplicate Claim Check", icon: "🔁" },  // ← NEW
];

const riskColor = { high: "#EF4444", medium: "#F59E0B", low: "#34D399", clean: "#34D399" };
const riskBg    = { high: "rgba(239,68,68,0.12)", medium: "rgba(245,158,11,0.12)", low: "rgba(52,211,153,0.12)", clean: "rgba(52,211,153,0.12)" };
const sevColor  = { high: "#EF4444", medium: "#F59E0B", low: "#6B7280" };
const sevBg     = { high: "rgba(239,68,68,0.1)", medium: "rgba(245,158,11,0.1)", low: "rgba(107,114,128,0.1)" };

export default function TamperingDetection() {
  const navigate = useNavigate();
  const { claimData, updateMany } = useClaim();
  const claim_id = claimData.claim_id;

  const [phase,         setPhase]         = useState("idle");
  const [result,        setResult]        = useState(null);
  const [error,         setError]         = useState(null);
  const [animateIn,     setAnimateIn]     = useState(false);
  const [activeTab,     setActiveTab]     = useState("findings");
  const [visibleChecks, setVisibleChecks] = useState([]);

  const hasRun = useRef(false);

  useEffect(() => {
    setTimeout(() => setAnimateIn(true), 80);
    if (claim_id && !hasRun.current) {
      hasRun.current = true;
      runTampering();
    }
  }, []);

  async function runTampering() {
    if (!claim_id) {
      setError("No active claim session. Please restart from Document Upload.");
      setPhase("error");
      return;
    }

    const token =
      localStorage.getItem("fs_token")    ||
      localStorage.getItem("token")       ||
      localStorage.getItem("access_token")||
      sessionStorage.getItem("fs_token")  ||
      sessionStorage.getItem("token")     ||
      sessionStorage.getItem("access_token");

    if (!token) {
      setError("Session expired — no auth token found. Please log in again.");
      setPhase("error");
      return;
    }

    setPhase("scanning");
    setVisibleChecks([]);
    setError(null);

    // Stagger all 7 check cards (including the new duplicate check)
    CHECK_META.forEach((_, i) => {
      setTimeout(() => setVisibleChecks(prev => [...prev, i]), 400 + i * 700);
    });

    const animEnd = 400 + CHECK_META.length * 700 + 600;

    try {
      const res = await fetch(`${BASE_URL}/verify/tampering/${claim_id}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type":  "application/json",
          "Accept":        "application/json",
        },
      });

      const contentType = res.headers.get("content-type") || "";
      let data;
      if (contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Server returned ${res.status}: ${text.slice(0, 120)}`);
      }

      if (!res.ok) {
        throw new Error(
          data.detail ||
          (typeof data === "string" ? data : `HTTP ${res.status} — Tampering detection failed.`)
        );
      }

      setTimeout(() => {
        setResult(data);
        updateMany({
          tampering_result:   data,
          tampering_detected: data.tampering_detected,
          tampering_score:    data.tampering_score_added,
          fraud_score:        data.cumulative_fraud_score,
          risk_level:         data.risk_level,
        });
        setPhase("done");
      }, animEnd);

    } catch (e) {
      setTimeout(() => {
        setError(e.message || "Tampering detection failed.");
        setPhase("error");
      }, animEnd);
    }
  }

  const isDone     = phase === "done";
  const isScanning = phase === "scanning";

  const findingMap = {};
  if (result?.findings) result.findings.forEach(f => { findingMap[f.id] = f; });

  const getCheckStatus = (id, idx) => {
    if (!visibleChecks.includes(idx)) return "pending";
    if (!isDone) return "running";
    return findingMap[id]?.status || "clean";
  };

  const overallRisk = result?.overall_risk || "low";

  // Pull the duplicate finding out for a special callout when relevant
  const duplicateFinding = result?.findings?.find(f => f.id === "duplicate");

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0A0A0F",
      color: "#E2E8F0",
      fontFamily: "'Inter', sans-serif",
      display: "flex",
      flexDirection: "column",
    }}>
      <style>{`
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
      `}</style>

      {/* ── Sticky Nav ── */}
      <nav style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 32px",borderBottom:"1px solid rgba(139,92,246,0.15)",background:"#0F0F1A",position:"sticky",top:0,zIndex:100,flexShrink:0 }}>
        <button onClick={() => navigate("/dashboard")} style={navBtn}>← Dashboard</button>
        <div style={{ display:"flex",alignItems:"center",gap:10 }}>
          {/* <div style={{ width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,#7C3AED,#4F46E5)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,boxShadow:"0 0 16px rgba(124,58,237,0.4)" }}>C</div> */}
          <span style={{ fontWeight:700,fontSize:18,letterSpacing:"-0.5px" }}>Claim<span style={{ color:"#8B5CF6" }}>GuardAI</span></span>
        </div>
        <span style={{ color:"#6B7280",fontSize:13 }}>Claim Verification Flow</span>
      </nav>

      {/* ── Stepper ── */}
      <div style={{ background:"#0F0F1A",borderBottom:"1px solid rgba(139,92,246,0.1)",flexShrink:0,overflowX:"auto",scrollbarWidth:"none" }}>
        <div style={{ display:"flex",alignItems:"center",padding:"16px 32px",gap:0,width:"100%",boxSizing:"border-box" }}>
          {STEPS.map((step, idx) => {
            const done = step.id < 5, current = step.id === 5;
            return (
              <div key={step.id} style={{ display:"flex",alignItems:"center",flex:1,minWidth:0 }}>
                <div onClick={() => navigate(step.path)} style={{ display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer",gap:5,flexShrink:0 }}>
                  <div style={{ width:32,height:32,borderRadius:"50%",background:done?"#059669":current?"linear-gradient(135deg,#7C3AED,#4F46E5)":"#1A1A2E",border:current?"2px solid #8B5CF6":done?"2px solid #059669":"2px solid #2D2D4E",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:done||current?"#fff":"#4B5563",boxShadow:current?"0 0 14px rgba(124,58,237,0.5)":"none" }}>{done?"✓":step.id}</div>
                  <span style={{ fontSize:10,fontWeight:current?600:400,color:current?"#A78BFA":done?"#34D399":"#4B5563",whiteSpace:"nowrap",maxWidth:90,textAlign:"center",overflow:"hidden",textOverflow:"ellipsis" }}>{step.label}</span>
                </div>
                {idx < STEPS.length - 1 && <div style={{ flex:1,height:2,margin:"0 6px",marginBottom:20,background:done?"#059669":"rgba(139,92,246,0.15)",borderRadius:2,minWidth:8 }} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Scrollable Main ── */}
      <div style={{ flex:1,overflowY:"auto",paddingBottom:100 }}>
        <div style={{ padding:"28px 32px 0",maxWidth:1100,width:"100%",margin:"0 auto",boxSizing:"border-box",opacity:animateIn?1:0,transform:animateIn?"translateY(0)":"translateY(18px)",transition:"all 0.45s ease" }}>

          {/* Header */}
          <div style={{ marginBottom:24,display:"flex",alignItems:"center",gap:14,flexWrap:"wrap" }}>
            <div style={{ width:40,height:40,borderRadius:10,flexShrink:0,background:"linear-gradient(135deg,rgba(124,58,237,0.15),rgba(79,70,229,0.15))",border:"1px solid rgba(139,92,246,0.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>🔍</div>
            <div>
              <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:"#F1F5F9",letterSpacing:"-0.5px" }}>Tampering Detection</h1>
              <p style={{ margin:0,fontSize:13,color:"#6B7280" }}>Step 5 of 6 — Multi-layer forensic analysis + duplicate claim check</p>
            </div>
            {isDone && (
              <div style={{ marginLeft:"auto",padding:"8px 18px",borderRadius:20,fontWeight:700,fontSize:13,background:riskBg[overallRisk],border:`1px solid ${riskColor[overallRisk]}40`,color:riskColor[overallRisk] }}>
                {overallRisk.toUpperCase()} RISK
              </div>
            )}
          </div>

          {/* No-claim warning */}
          {!claim_id && (
            <div style={alertBox("rgba(239,68,68,0.12)","rgba(239,68,68,0.3)")}>
              ⚠️ No active claim. <span onClick={() => navigate("/claim/upload")} style={{ color:"#A78BFA",cursor:"pointer",textDecoration:"underline" }}>Go to Upload</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{ ...alertBox("rgba(239,68,68,0.1)","rgba(239,68,68,0.25)"),display:"flex",alignItems:"center",gap:12 }}>
              <span>❌ {error}</span>
              {claim_id && <button onClick={() => { hasRun.current = false; runTampering(); }} style={{ ...primaryBtn,padding:"6px 14px",fontSize:12 }}>Retry</button>}
            </div>
          )}

          {/* Previous score pill */}
          {claimData.fraud_score > 0 && (isScanning || isDone) && (
            <div style={{ background:"rgba(139,92,246,0.06)",border:"1px solid rgba(139,92,246,0.2)",borderRadius:10,padding:"12px 18px",display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10 }}>
              <span style={{ fontSize:13,color:"#9CA3AF" }}>Fraud score entering this layer:</span>
              <span style={{ fontSize:18,fontWeight:700,color:claimData.fraud_score>70?"#EF4444":claimData.fraud_score>40?"#F59E0B":"#34D399" }}>{claimData.fraud_score}</span>
            </div>
          )}

          {/* Scan progress bar */}
          {isScanning && (
            <div style={{ background:"#13131F",border:"1px solid rgba(139,92,246,0.2)",borderRadius:14,padding:24,marginBottom:24 }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12 }}>
                <span style={{ fontSize:14,color:"#A78BFA",fontWeight:600 }}>Running Forensic Scans…</span>
                <span style={{ fontSize:13,color:"#6B7280" }}>{visibleChecks.length}/{CHECK_META.length}</span>
              </div>
              <div style={{ height:8,background:"#1A1A2E",borderRadius:4,overflow:"hidden",marginBottom:12 }}>
                <div style={{ height:"100%",borderRadius:4,width:`${(visibleChecks.length/CHECK_META.length)*100}%`,background:"linear-gradient(90deg,#7C3AED,#A78BFA)",boxShadow:"0 0 12px rgba(124,58,237,0.5)",transition:"width 0.5s ease" }} />
              </div>
              <div style={{ fontSize:13,color:"#6B7280" }}>
                {visibleChecks.length > 0 && CHECK_META[visibleChecks.length - 1]
                  ? <>Currently: <span style={{ color:"#E2E8F0" }}>{CHECK_META[visibleChecks.length - 1]?.label}</span></>
                  : "Initialising…"}
              </div>
            </div>
          )}

          {/* Check cards grid — now 7 cards (6 tampering + 1 duplicate) */}
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(280px, 1fr))",gap:14,marginBottom:28 }}>
            {CHECK_META.map((check, i) => {
              const status  = getCheckStatus(check.id, i);
              const finding = findingMap[check.id];
              const sev     = finding?.severity;

              // Duplicate check card gets a distinct purple tint when clean
              const isDuplicate = check.id === "duplicate";
              return (
                <div key={check.id} style={{
                  background: "#13131F",
                  border: `1px solid ${
                    status === "warning" ? (sevColor[sev] || "#F59E0B") + "40"
                    : status === "clean" && isDuplicate ? "rgba(167,139,250,0.25)"
                    : status === "clean" ? "rgba(52,211,153,0.2)"
                    : "rgba(139,92,246,0.15)"
                  }`,
                  borderRadius:12, padding:"16px 18px",
                  display:"flex", alignItems:"center", gap:14,
                  opacity: status === "pending" ? 0.35 : 1,
                  transition:"all 0.4s ease",
                }}>
                  <div style={{
                    width:38, height:38, borderRadius:10, flexShrink:0,
                    background: status === "running"  ? "rgba(124,58,237,0.2)"
                               : status === "warning" ? (sevBg[sev] || "rgba(245,158,11,0.1)")
                               : status === "clean" && isDuplicate ? "rgba(167,139,250,0.12)"
                               : status === "clean"  ? "rgba(52,211,153,0.12)"
                               : "#1A1A2E",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:18,
                  }}>{check.icon}</div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ fontSize:13,fontWeight:600,color:"#E2E8F0",marginBottom:3 }}>{check.label}</div>
                    <div style={{ fontSize:11,color:"#6B7280",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>
                      {isDone && finding ? finding.detail.slice(0, 55) + (finding.detail.length > 55 ? "…" : "") : "Analysing…"}
                    </div>
                  </div>
                  <div style={{ flexShrink:0 }}>
                    {status === "running" && <div style={{ width:18,height:18,border:"2px solid #7C3AED",borderTopColor:"transparent",borderRadius:"50%",animation:"spin 0.8s linear infinite" }} />}
                    {status === "clean"   && <span style={{ color: isDuplicate ? "#A78BFA" : "#34D399", fontSize:18 }}>✓</span>}
                    {status === "warning" && <span style={{ color:sevColor[sev]||"#F59E0B",fontSize:18 }}>⚠</span>}
                    {status === "pending" && <span style={{ color:"#2D2D4E",fontSize:18 }}>○</span>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Results ── */}
          {isDone && result && (
            <>
              {/* ── Duplicate claim callout banner (only when a duplicate was found) ── */}
              {duplicateFinding?.status === "warning" && (
                <div style={{
                  background: "rgba(239,68,68,0.08)",
                  border: "1px solid rgba(239,68,68,0.35)",
                  borderLeft: "4px solid #EF4444",
                  borderRadius: 12, padding: "18px 22px",
                  marginBottom: 20,
                  display: "flex", alignItems: "flex-start", gap: 14,
                  animation: "fadeIn 0.4s ease",
                }}>
                  <span style={{ fontSize: 26, flexShrink: 0 }}>🔁</span>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "#EF4444", marginBottom: 6 }}>
                      Duplicate Claim Detected
                    </div>
                    <div style={{ fontSize: 13, color: "#9CA3AF", lineHeight: 1.7 }}>
                      {duplicateFinding.detail}
                    </div>
                    {duplicateFinding.duplicate_claim_id && (
                      <div style={{ marginTop: 10, fontSize: 12, color: "#6B7280" }}>
                        Matching claim ID:{" "}
                        <span style={{ color: "#A78BFA", fontWeight: 600 }}>
                          #{duplicateFinding.duplicate_claim_id}
                        </span>
                        {duplicateFinding.duplicate_fields && (
                          <span style={{ marginLeft: 8 }}>
                            · Matched on: <span style={{ color: "#E2E8F0" }}>{duplicateFinding.duplicate_fields.join(", ")}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div style={{ marginLeft:"auto",textAlign:"right",flexShrink:0 }}>
                    <div style={{ fontSize:11,color:"#6B7280",marginBottom:2 }}>Penalty Added</div>
                    <div style={{ fontSize:22,fontWeight:800,color:"#EF4444" }}>+{duplicateFinding.penalty ?? 30}</div>
                  </div>
                </div>
              )}

              {/* Summary stat cards */}
              <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(140px, 1fr))",gap:14,marginBottom:20 }}>
                {[
                  { label:"Checks Run",       value:result.findings?.length ?? 7,       color:"#A78BFA" },
                  { label:"Clean",            value:result.clean_count,                  color:"#34D399" },
                  { label:"Warnings",         value:result.warnings_count,               color:"#F59E0B" },
                  { label:"High Severity",    value:result.high_severity_count,          color:"#EF4444" },
                  { label:"Score Added",      value:`+${result.tampering_score_added}`,  color:result.tampering_score_added>0?"#EF4444":"#34D399" },
                  { label:"Cumulative Score", value:result.cumulative_fraud_score,       color:result.cumulative_fraud_score>70?"#EF4444":result.cumulative_fraud_score>40?"#F59E0B":"#34D399" },
                ].map(s => (
                  <div key={s.label} style={{ background:"#13131F",border:"1px solid rgba(139,92,246,0.12)",borderRadius:12,padding:"14px 16px",textAlign:"center" }}>
                    <div style={{ fontSize:24,fontWeight:700,color:s.color }}>{s.value}</div>
                    <div style={{ fontSize:11,color:"#6B7280",marginTop:4 }}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Score update banner */}
              <div style={{
                background: result.tampering_score_added > 0 ? "rgba(239,68,68,0.07)" : "rgba(52,211,153,0.07)",
                border: `1px solid ${result.tampering_score_added > 0 ? "rgba(239,68,68,0.25)" : "rgba(52,211,153,0.25)"}`,
                borderRadius:12, padding:"18px 22px",
                display:"flex", alignItems:"center", justifyContent:"space-between",
                flexWrap:"wrap", gap:14, marginBottom:24,
              }}>
                <div>
                  <div style={{ fontSize:14,fontWeight:600,color:"#F1F5F9",marginBottom:4 }}>
                    {result.tampering_score_added > 0 ? "⚠️ Issues Found" : "✅ No Issues Detected"}
                  </div>
                  <div style={{ fontSize:13,color:"#9CA3AF" }}>{result.summary}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:11,color:"#6B7280",textTransform:"uppercase",letterSpacing:0.8,marginBottom:2 }}>Cumulative Score</div>
                  <div style={{ fontSize:32,fontWeight:800,color:result.cumulative_fraud_score>70?"#EF4444":result.cumulative_fraud_score>40?"#F59E0B":"#34D399" }}>
                    {result.cumulative_fraud_score}
                  </div>
                  <div style={{ fontSize:12,fontWeight:600,color:riskColor[result.risk_level?.toLowerCase()]||"#E2E8F0" }}>
                    {result.risk_level} Risk
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div style={{ display:"flex",gap:4,borderBottom:"1px solid rgba(139,92,246,0.15)",marginBottom:20 }}>
                {[
                  { id:"findings", label:`All Findings (${result.findings?.length ?? 0})` },
                  { id:"warnings", label:`Warnings (${result.warnings_count})` },
                ].map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ padding:"10px 20px",background:"transparent",border:"none",borderBottom:activeTab===tab.id?"2px solid #7C3AED":"2px solid transparent",color:activeTab===tab.id?"#A78BFA":"#6B7280",fontWeight:activeTab===tab.id?600:400,fontSize:14,cursor:"pointer",marginBottom:-1 }}>{tab.label}</button>
                ))}
              </div>

              {activeTab === "findings" && (
                <div style={{ display:"flex",flexDirection:"column",gap:14,animation:"fadeIn 0.3s ease",paddingBottom:8 }}>
                  {(result.findings || []).map((f, i) => (
                    <div key={i} style={{
                      background:"#13131F",
                      border:`1px solid ${f.status==="warning"?(sevColor[f.severity]||"#F59E0B")+"40":"rgba(52,211,153,0.2)"}`,
                      borderLeft:`4px solid ${f.status==="warning"?(sevColor[f.severity]||"#F59E0B"):"#34D399"}`,
                      borderRadius:12, padding:"18px 20px", display:"flex", gap:14, alignItems:"flex-start",
                    }}>
                      <div style={{ width:36,height:36,borderRadius:8,flexShrink:0,background:f.status==="warning"?(sevBg[f.severity]||"rgba(245,158,11,0.1)"):"rgba(52,211,153,0.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18 }}>
                        {f.status==="warning"?(f.severity==="high"?"🔴":f.severity==="medium"?"🟡":"🔵"):"✅"}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:6,flexWrap:"wrap" }}>
                          <span style={{ fontSize:14,fontWeight:600,color:"#F1F5F9" }}>{f.title}</span>
                          {f.severity && <span style={{ padding:"2px 10px",borderRadius:10,fontSize:11,fontWeight:700,background:sevBg[f.severity]||"rgba(107,114,128,0.1)",color:sevColor[f.severity]||"#6B7280",textTransform:"uppercase",letterSpacing:0.8 }}>{f.severity}</span>}
                          {f.region   && <span style={{ padding:"2px 10px",borderRadius:10,fontSize:11,background:"rgba(139,92,246,0.12)",color:"#A78BFA",border:"1px solid rgba(139,92,246,0.2)" }}>📍 {f.region}</span>}
                          {/* Show matching claim ID badge for duplicate findings */}
                          {f.id === "duplicate" && f.duplicate_claim_id && (
                            <span style={{ padding:"2px 10px",borderRadius:10,fontSize:11,background:"rgba(239,68,68,0.1)",color:"#EF4444",border:"1px solid rgba(239,68,68,0.25)" }}>
                              Matches Claim #{f.duplicate_claim_id}
                            </span>
                          )}
                        </div>
                        <p style={{ margin:0,fontSize:13,color:"#9CA3AF",lineHeight:1.6 }}>{f.detail}</p>
                        {f.duplicate_fields?.length > 0 && (
                          <div style={{ marginTop:8,display:"flex",gap:6,flexWrap:"wrap" }}>
                            <span style={{ fontSize:11,color:"#6B7280" }}>Matched fields:</span>
                            {f.duplicate_fields.map(field => (
                              <span key={field} style={{ fontSize:11,fontWeight:600,color:"#F59E0B",background:"rgba(245,158,11,0.08)",border:"1px solid rgba(245,158,11,0.2)",borderRadius:5,padding:"1px 7px" }}>{field}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "warnings" && (
                <div style={{ display:"flex",flexDirection:"column",gap:14,animation:"fadeIn 0.3s ease",paddingBottom:8 }}>
                  {(result.findings || []).filter(f => f.status === "warning").length === 0 ? (
                    <div style={{ background:"rgba(52,211,153,0.07)",border:"1px solid rgba(52,211,153,0.2)",borderRadius:12,padding:"32px",textAlign:"center" }}>
                      <div style={{ fontSize:32,marginBottom:10 }}>✅</div>
                      <div style={{ fontSize:16,color:"#34D399",fontWeight:600 }}>No warnings — document appears authentic</div>
                    </div>
                  ) : (
                    (result.findings || []).filter(f => f.status === "warning").map((f, i) => (
                      <div key={i} style={{ background:"#13131F",border:`1px solid ${(sevColor[f.severity]||"#F59E0B")}40`,borderLeft:`4px solid ${sevColor[f.severity]||"#F59E0B"}`,borderRadius:12,padding:"18px 20px",display:"flex",gap:14,alignItems:"flex-start" }}>
                        <span style={{ fontSize:22 }}>{f.severity==="high"?"🔴":f.severity==="medium"?"🟡":"🔵"}</span>
                        <div>
                          <div style={{ fontSize:14,fontWeight:600,color:"#F1F5F9",marginBottom:4 }}>{f.title}</div>
                          <p style={{ margin:0,fontSize:13,color:"#9CA3AF",lineHeight:1.6 }}>{f.detail}</p>
                          {f.duplicate_fields?.length > 0 && (
                            <div style={{ marginTop:8,display:"flex",gap:6,flexWrap:"wrap" }}>
                              <span style={{ fontSize:11,color:"#6B7280" }}>Matched fields:</span>
                              {f.duplicate_fields.map(field => (
                                <span key={field} style={{ fontSize:11,fontWeight:600,color:"#F59E0B",background:"rgba(245,158,11,0.08)",border:"1px solid rgba(245,158,11,0.2)",borderRadius:5,padding:"1px 7px" }}>{field}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}

        </div>
      </div>

      {/* ── Sticky Bottom Bar ── */}
      <div style={{ position:"sticky",bottom:0,background:"#0F0F1AEE",borderTop:"1px solid rgba(139,92,246,0.2)",padding:"14px 32px",display:"flex",alignItems:"center",justifyContent:"space-between",backdropFilter:"blur(10px)",zIndex:50,flexShrink:0 }}>
        <div style={{ display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:8,height:8,borderRadius:"50%",background:isDone?riskColor[overallRisk]:"#A78BFA",boxShadow:isDone?`0 0 8px ${riskColor[overallRisk]}80`:"0 0 8px rgba(167,139,250,0.5)" }} />
          <span style={{ fontSize:13,color:"#6B7280" }}>
            {isDone
              ? `Done — ${result.warnings_count} warning(s)${duplicateFinding?.status==="warning" ? " · Duplicate detected" : ""}, cumulative score: ${result.cumulative_fraud_score}`
              : isScanning ? "Forensic analysis running…"
              : "Pending"}
          </span>
        </div>
        <div style={{ display:"flex",gap:12 }}>
          <button onClick={() => navigate("/claim/fraud-score")} style={skipBtn}>Skip →</button>
          <button onClick={() => navigate("/claim/fraud-score")} disabled={!isDone} style={{ ...primaryBtn,opacity:isDone?1:0.4,cursor:isDone?"pointer":"not-allowed" }}>
            Next: Fraud Score →
          </button>
        </div>
      </div>

    </div>
  );
}

const navBtn     = { display:"flex",alignItems:"center",gap:8,background:"transparent",border:"1px solid rgba(139,92,246,0.3)",color:"#A78BFA",padding:"8px 14px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:500 };
const primaryBtn = { padding:"10px 26px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:700,fontSize:14,cursor:"pointer",boxShadow:"0 0 18px rgba(124,58,237,0.4)",transition:"all 0.2s" };
const skipBtn    = { padding:"10px 20px",background:"transparent",border:"1px solid rgba(139,92,246,0.25)",color:"#6B7280",borderRadius:8,cursor:"pointer",fontSize:14,fontWeight:500 };
function alertBox(bg, border) { return { background:bg,border:`1px solid ${border}`,borderRadius:10,padding:"14px 18px",fontSize:13,color:"#E2E8F0",marginBottom:20,lineHeight:1.6 }; }