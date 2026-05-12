// import { useState, useEffect, useRef } from "react";
// import { useNavigate } from "react-router-dom";
// import { useClaim } from "../context/ClaimContext";
// import { getFraudScore, getToken } from "../services/api";

// const BASE_URL = "http://localhost:8000";

// const STEPS = [
//   { id: 1, label: "Document Upload",     path: "/claim/upload" },
//   { id: 2, label: "OCR & Email",         path: "/claim/ocr-email" },
//   { id: 3, label: "GST Validation",      path: "/claim/gst-validation" },
//   { id: 4, label: "Cost Intelligence",   path: "/claim/cost" },
//   { id: 5, label: "Tampering Detection", path: "/claim/tampering" },
//   { id: 6, label: "Fraud Score",         path: "/claim/fraud-score" },
// ];

// const DECISION_CONFIG = {
//   approve: { label: "✓ Approved",       color: "#34D399", bg: "rgba(52,211,153,0.12)",  border: "rgba(52,211,153,0.3)"  },
//   review:  { label: "🔍 Manual Review", color: "#F59E0B", bg: "rgba(245,158,11,0.12)",  border: "rgba(245,158,11,0.3)"  },
//   reject:  { label: "✕ Rejected",       color: "#EF4444", bg: "rgba(239,68,68,0.12)",   border: "rgba(239,68,68,0.3)"   },
// };

// // ── Email status → breakdown row (fallback if backend omits it) ───────────────
// function emailStatusToBreakdown(emailStatus) {
//   const status = (emailStatus || "").toLowerCase();
//   if (status === "confirmed" || status === "sent") {
//     return { icon: "📧", label: "Email Verification", penalty: 0,  result: emailStatus, detail: "Employee confirmed the claim via email — no penalty applied.", weight: 15 };
//   }
//   if (status === "no response" || status === "no_response") {
//     return { icon: "📧", label: "Email Verification", penalty: 20, result: "No Response", detail: "Employee did not respond to the verification email within the deadline.", weight: 15 };
//   }
//   if (status === "pending") {
//     return { icon: "📧", label: "Email Verification", penalty: 10, result: "Pending", detail: "Verification email sent but no response received yet.", weight: 15 };
//   }
//   return { icon: "📧", label: "Email Verification", penalty: 0, result: emailStatus || "Unknown", detail: "Email verification status could not be determined.", weight: 15 };
// }

// // ── Tampering DB fields → breakdown row ──────────────────────────────────────
// // Reads the real values that the Tampering Detection step stored:
// //   tampering_score_added  — exact penalty points added (0 if clean)
// //   tampering_detected     — boolean / string from DB
// //   risk_level             — overall risk at that point
// function tamperingToBreakdown(data) {
//   // The score API should return these fields; fall back to 0 / false if absent
//   const scoreAdded = Number(data.tampering_score_added ?? 0);
//   const detected   = data.tampering_detected;         // true / false / "true" / "false" / null
//   const isDetected = detected === true || detected === "true" || detected === 1;
//   const riskLevel  = (data.tampering_risk_level || data.risk_level || "Low");

//   // Build a human-readable result string
//   const result = isDetected
//     ? `Tampering Detected — ${riskLevel} Risk`
//     : "Clean — No Tampering Detected";

//   const detail = isDetected
//     ? `Forensic analysis flagged document anomalies (${riskLevel.toLowerCase()} severity). +${scoreAdded} pts added to fraud score.`
//     : "All forensic checks passed — metadata, fonts, pixel analysis, hash and ELA were clean.";

//   return {
//     icon:    "🔍",
//     label:   "Tampering Detection",
//     penalty: scoreAdded,
//     result,
//     detail,
//     weight:  25,   // tampering carries higher weight in the overall score
//   };
// }

// export default function FraudScore() {
//   const navigate                  = useNavigate();
//   const { claimData, updateMany } = useClaim();

//   const [loading,       setLoading]       = useState(true);
//   const [error,         setError]         = useState(null);
//   const [scoreData,     setScoreData]     = useState(null);
//   const [animateIn,     setAnimateIn]     = useState(false);
//   const [scoreAnimated, setScoreAnimated] = useState(false);
//   const [displayScore,  setDisplayScore]  = useState(0);
//   const [activeTab,     setActiveTab]     = useState("breakdown");
//   const [decision,      setDecision]      = useState(null);
//   const [pendingDec,    setPendingDec]    = useState(null);
//   const [showConfirm,   setShowConfirm]   = useState(false);
//   const [submitting,    setSubmitting]    = useState(false);
//   const [submitted,     setSubmitted]     = useState(false);
//   const animRef = useRef(null);

//   // ── Fetch score ───────────────────────────────────────────────────────────
//   useEffect(() => {
//     const fetchScore = async () => {
//       const claimId = claimData.claim_id;
//       if (!claimId) {
//         setError("No claim ID found. Please restart the verification flow.");
//         setLoading(false);
//         return;
//       }
//       try {
//         const res  = await fetch(`${BASE_URL}/score/${claimId}`, {
//           headers: { Authorization: `Bearer ${getToken()}` },
//         });
//         const data = await res.json();
//         if (!res.ok) throw new Error(data.detail || "Failed to fetch fraud score");

//         // ── Normalise score_breakdown ─────────────────────────────────────
//         if (!Array.isArray(data.score_breakdown)) {
//           data.score_breakdown = [];
//         }

//         // ── 1. Patch / insert Email row ───────────────────────────────────
//         const emailIdx = data.score_breakdown.findIndex(
//           r => r.label?.toLowerCase().includes("email")
//         );
//         const correctEmailRow = emailStatusToBreakdown(data.email_status);
//         if (emailIdx !== -1) {
//           data.score_breakdown[emailIdx] = { ...data.score_breakdown[emailIdx], ...correctEmailRow };
//         } else {
//           data.score_breakdown.push(correctEmailRow);
//         }

//         // ── 2. Patch / insert Tampering row from real DB values ───────────
//         // We always rebuild this row from the raw tampering fields so no
//         // hardcoded penalty ever leaks through from the backend's guess.
//         const tamperingIdx = data.score_breakdown.findIndex(
//           r => r.label?.toLowerCase().includes("tamper")
//         );
//         const correctTamperingRow = tamperingToBreakdown(data);   // reads DB fields
//         if (tamperingIdx !== -1) {
//           // Replace backend's row entirely with the DB-sourced one
//           data.score_breakdown[tamperingIdx] = {
//             ...data.score_breakdown[tamperingIdx],
//             ...correctTamperingRow,
//           };
//         } else {
//           // Not present at all — insert it before the email row for logical ordering
//           // Preferred order: GST → Cost → Tampering → Email
//           const insertBefore = data.score_breakdown.findIndex(
//             r => r.label?.toLowerCase().includes("email")
//           );
//           if (insertBefore !== -1) {
//             data.score_breakdown.splice(insertBefore, 0, correctTamperingRow);
//           } else {
//             data.score_breakdown.push(correctTamperingRow);
//           }
//         }

//         setScoreData(data);
//         setDecision(data.decision || null);
//         updateMany({
//           fraud_score:  data.fraud_score,
//           risk_level:   data.risk_level,
//           gst_result:   data.gst_result,
//           cost_result:  data.cost_result,
//           email_status: data.email_status,
//         });
//       } catch (err) {
//         setError(err.message || "Could not load score data.");
//       } finally {
//         setLoading(false);
//       }
//     };
//     fetchScore();
//   }, [claimData.claim_id]);

//   // ── Animate score ring ────────────────────────────────────────────────────
//   useEffect(() => {
//     if (!scoreData) return;
//     setTimeout(() => setAnimateIn(true), 100);
//     setTimeout(() => {
//       setScoreAnimated(true);
//       const target = scoreData.fraud_score;
//       let current  = 0;
//       const step   = () => {
//         current += 1.2;
//         if (current >= target) { setDisplayScore(target); return; }
//         setDisplayScore(Math.round(current));
//         animRef.current = requestAnimationFrame(step);
//       };
//       animRef.current = requestAnimationFrame(step);
//     }, 600);
//     return () => cancelAnimationFrame(animRef.current);
//   }, [scoreData]);

//   const FRAUD_SCORE = scoreData?.fraud_score ?? 0;
//   const RISK_LABEL  = scoreData?.risk_label  ?? "UNKNOWN";
//   const RISK_LEVEL  = FRAUD_SCORE <= 25 ? "low" : FRAUD_SCORE <= 50 ? "medium" : "high";
//   const RISK_COLOR  = { low: "#34D399", medium: "#F59E0B", high: "#EF4444" }[RISK_LEVEL];
//   const RISK_BG     = { low: "rgba(52,211,153,0.12)", medium: "rgba(245,158,11,0.12)", high: "rgba(239,68,68,0.12)" }[RISK_LEVEL];

//   const circumference = 2 * Math.PI * 88;
//   const strokeDash    = scoreAnimated ? circumference - (displayScore / 100) * circumference : circumference;

//   const priorityColor = { high: "#EF4444", medium: "#F59E0B", low: "#6B7280" };
//   const priorityBg    = { high: "rgba(239,68,68,0.1)", medium: "rgba(245,158,11,0.1)", low: "rgba(107,114,128,0.1)" };

//   const buildRecommendations = (breakdown) => {
//     const recs = [];
//     breakdown?.forEach(item => {
//       if (item.penalty >= 20) recs.push({ priority: "high",   action: `Investigate ${item.label}`, reason: item.detail });
//       else if (item.penalty >= 10) recs.push({ priority: "medium", action: `Review ${item.label}`,      reason: item.detail });
//     });
//     if (recs.length === 0) {
//       recs.push({ priority: "low", action: "Standard processing", reason: "All verification layers passed. Proceed with normal approval workflow." });
//     }
//     return recs;
//   };

//   // ── Submit decision ───────────────────────────────────────────────────────
//   const handleConfirmDecision = async () => {
//     setSubmitting(true);
//     try {
//       const res = await fetch(`${BASE_URL}/score/${scoreData.claim_id}/decision`, {
//         method:  "PATCH",
//         headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
//         body: JSON.stringify({ decision: pendingDec }),
//       });
//       if (!res.ok) {
//         const err = await res.json().catch(() => ({}));
//         throw new Error(err.detail || "Failed to save decision");
//       }
//       setDecision(pendingDec);
//     } catch (e) {
//       console.error("Decision save failed:", e);
//     } finally {
//       setSubmitting(false);
//       setSubmitted(true);
//       setShowConfirm(false);
//       setPendingDec(null);
//       setTimeout(() => navigate("/dashboard"), 1400);
//     }
//   };

//   // ── PDF Download ──────────────────────────────────────────────────────────
//   const handleDownloadPDF = async () => {
//     if (!scoreData) return;
//     if (!window.jspdf) {
//       await new Promise((resolve, reject) => {
//         const s = document.createElement("script");
//         s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
//         s.onload = resolve; s.onerror = reject;
//         document.head.appendChild(s);
//       });
//     }
//     const { jsPDF } = window.jspdf;
//     const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
//     const d   = scoreData;
//     const ts  = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
//     const pw  = doc.internal.pageSize.getWidth();
//     let   y   = 18;

//     const addLine    = (text, opts = {}) => { const { size=11,bold=false,color=[17,24,39],indent=14,gap=6 }=opts; doc.setFontSize(size);doc.setFont("helvetica",bold?"bold":"normal");doc.setTextColor(...color);doc.text(String(text),indent,y);y+=gap; };
//     const addSection = (title) => { y+=4;doc.setFillColor(243,244,246);doc.rect(10,y-5,pw-20,9,"F");addLine(title,{bold:true,size:12,color:[55,65,81],gap:8});y+=1; };
//     const addKeyVal  = (key,val,highlight=false) => { doc.setFontSize(10);doc.setFont("helvetica","bold");doc.setTextColor(107,114,128);doc.text(key+":",14,y);doc.setFont("helvetica","normal");doc.setTextColor(...(highlight?[220,38,38]:[17,24,39]));doc.text(String(val??"N/A"),60,y);y+=6; };
//     const safe       = (str) => String(str??"").replace(/₹/g,"Rs.").replace(/[^\x00-\x7E\u00A0-\u00FF]/g,"").trim();

//     doc.setFillColor(124,58,237);doc.rect(0,0,pw,22,"F");
//     doc.setFontSize(16);doc.setFont("helvetica","bold");doc.setTextColor(255,255,255);
//     doc.text("FraudShield - Fraud Score Report",14,14);
//     doc.setFontSize(9);doc.setFont("helvetica","normal");
//     doc.text(`Generated: ${ts} IST`,pw-14,14,{align:"right"});
//     y=30;

//     const scoreColor = FRAUD_SCORE<=25?[5,150,105]:FRAUD_SCORE<=50?[217,119,6]:[220,38,38];
//     doc.setFontSize(48);doc.setFont("helvetica","bold");doc.setTextColor(...scoreColor);
//     doc.text(String(d.fraud_score),14,y+16);
//     doc.setFontSize(11);doc.setFont("helvetica","normal");doc.setTextColor(107,114,128);
//     doc.text("/ 100  Fraud Score",40,y+8);
//     doc.setFontSize(13);doc.setFont("helvetica","bold");doc.setTextColor(...scoreColor);
//     doc.text(d.risk_label,40,y+18);
//     doc.setFontSize(9);doc.setFont("helvetica","normal");doc.setTextColor(107,114,128);
//     doc.text("Higher score = higher fraud risk  |  0-25 Low | 26-50 Medium | 51-100 High",14,y+28);
//     y+=38;

//     addSection("Claim Details");
//     addKeyVal("Claim ID",d.claim_id);addKeyVal("Hospital",d.hospital_name);
//     addKeyVal("Amount",`Rs.${Number(d.amount).toLocaleString("en-IN")}`);addKeyVal("Filename",d.filename);
//     addKeyVal("GST Result",d.gst_result,d.gst_result==="Invalid");
//     addKeyVal("Tampering",d.tampering_detected?"Detected":"Clean",d.tampering_detected);
//     addKeyVal("Cost Risk",d.cost_result,["High","Critical"].includes(d.cost_result));
//     addKeyVal("Email Status",d.email_status,d.email_status!=="Confirmed"&&d.email_status!=="Sent");
//     addKeyVal("HR Decision",d.decision?d.decision.toUpperCase():"Pending");

//     addSection("Score Breakdown (Penalty Points per Layer)");
//     (d.score_breakdown||[]).forEach(item=>{
//       const col=item.penalty>=20?[220,38,38]:item.penalty>=10?[217,119,6]:[5,150,105];
//       doc.setFontSize(10);doc.setFont("helvetica","bold");doc.setTextColor(17,24,39);
//       doc.text(safe(item.label),14,y);
//       doc.setFont("helvetica","normal");doc.setTextColor(...col);
//       doc.text(`+${item.penalty} pts`,pw-14,y,{align:"right"});
//       doc.setTextColor(107,114,128);doc.setFontSize(9);
//       doc.text(safe(item.detail),14,y+5);y+=13;
//     });

//     addSection("AI Suggestion");
//     doc.setFontSize(10);doc.setFont("helvetica","normal");doc.setTextColor(17,24,39);
//     const lines=doc.splitTextToSize(safe(d.ai_suggestion),pw-28);
//     doc.text(lines,14,y);y+=lines.length*5+4;

//     const recs=buildRecommendations(d.score_breakdown);
//     addSection("Recommendations");
//     recs.forEach(rec=>{
//       const col=rec.priority==="high"?[220,38,38]:rec.priority==="medium"?[217,119,6]:[107,114,128];
//       doc.setFontSize(9);doc.setFont("helvetica","bold");doc.setTextColor(...col);
//       doc.text(rec.priority.toUpperCase(),14,y);
//       doc.setFont("helvetica","bold");doc.setTextColor(17,24,39);doc.setFontSize(10);
//       doc.text(rec.action,14,y+5);
//       doc.setFont("helvetica","normal");doc.setTextColor(107,114,128);doc.setFontSize(9);
//       const rlines=doc.splitTextToSize(rec.reason,pw-28);
//       doc.text(rlines,14,y+10);y+=10+rlines.length*4.5+4;
//     });

//     const pageCount=doc.internal.getNumberOfPages();
//     for(let i=1;i<=pageCount;i++){
//       doc.setPage(i);doc.setFontSize(8);doc.setTextColor(156,163,175);
//       doc.text("Auto-generated by FraudShield AI - Confidential",14,290);
//       doc.text(`Page ${i} of ${pageCount}`,pw-14,290,{align:"right"});
//     }
//     doc.save(`FraudScore_Claim_${d.claim_id}.pdf`);
//   };

//   // ── Loading / Error screens ───────────────────────────────────────────────
//   if (loading) return (
//     <div style={{ minHeight:"100vh",background:"#0A0A0F",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,fontFamily:"'Inter',sans-serif" }}>
//       <div style={{ width:44,height:44,border:"3px solid rgba(139,92,246,0.2)",borderTopColor:"#7C3AED",borderRadius:"50%",animation:"spin 0.9s linear infinite" }} />
//       <div style={{ color:"#6B7280",fontSize:14 }}>Loading fraud score…</div>
//       <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
//     </div>
//   );

//   if (error) return (
//     <div style={{ minHeight:"100vh",background:"#0A0A0F",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,padding:32,textAlign:"center",fontFamily:"'Inter',sans-serif" }}>
//       <div style={{ fontSize:40 }}>⚠️</div>
//       <div style={{ fontSize:18,fontWeight:600,color:"#EF4444" }}>Could not load score</div>
//       <div style={{ color:"#6B7280",fontSize:14,maxWidth:400 }}>{error}</div>
//       <button onClick={() => navigate("/dashboard")} style={{ marginTop:8,padding:"10px 24px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:600,cursor:"pointer",fontSize:14 }}>← Go to Dashboard</button>
//     </div>
//   );

//   const recommendations = buildRecommendations(scoreData.score_breakdown);

//   return (
//     <div style={{ minHeight:"100vh",background:"#0A0A0F",color:"#E2E8F0",fontFamily:"'Inter',sans-serif",display:"flex",flexDirection:"column",overflowY:"auto" }}>

//       {/* ── Top Nav ───────────────────────────────────────────────────────── */}
//       <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 32px",borderBottom:"1px solid rgba(139,92,246,0.15)",background:"#0F0F1A",position:"sticky",top:0,zIndex:100 }}>
//         <button onClick={() => navigate("/dashboard")} style={{ display:"flex",alignItems:"center",gap:8,background:"transparent",border:"1px solid rgba(139,92,246,0.3)",color:"#A78BFA",padding:"8px 16px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:500 }}>← Dashboard</button>
//         <div style={{ display:"flex",alignItems:"center",gap:10 }}>
//           {/* <div style={{ width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,#7C3AED,#4F46E5)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,boxShadow:"0 0 16px rgba(124,58,237,0.4)" }}>🛡️</div> */}
//           <span style={{ fontWeight:700,fontSize:18,letterSpacing:"-0.5px" }}>Fraud<span style={{ color:"#8B5CF6" }}>Shield</span></span>
//         </div>
//         <span style={{ color:"#6B7280",fontSize:13 }}>Claim Verification Flow</span>
//       </div>

//       {/* ── Stepper ───────────────────────────────────────────────────────── */}
//       <div style={{ background:"#0F0F1A",borderBottom:"1px solid rgba(139,92,246,0.1)",overflowX:"auto",scrollbarWidth:"none",flexShrink:0 }}>
//         <div style={{ display:"flex",alignItems:"center",padding:"16px 32px",width:"100%",boxSizing:"border-box" }}>
//           {STEPS.map((step, idx) => {
//             const done    = step.id < 6;
//             const current = step.id === 6;
//             return (
//               <div key={step.id} style={{ display:"flex",alignItems:"center",flex:1,minWidth:0 }}>
//                 <div onClick={() => navigate(step.path)} style={{ display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer",gap:5,flexShrink:0 }}>
//                   <div style={{ width:32,height:32,borderRadius:"50%",background:done?"#059669":current?"linear-gradient(135deg,#7C3AED,#4F46E5)":"#1A1A2E",border:current?"2px solid #8B5CF6":done?"2px solid #059669":"2px solid #2D2D4E",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:done||current?"#fff":"#4B5563",boxShadow:current?"0 0 14px rgba(124,58,237,0.5)":"none" }}>{done?"✓":step.id}</div>
//                   <span style={{ fontSize:10,fontWeight:current?600:400,color:current?"#A78BFA":done?"#34D399":"#4B5563",whiteSpace:"nowrap",maxWidth:90,textAlign:"center",overflow:"hidden",textOverflow:"ellipsis" }}>{step.label}</span>
//                 </div>
//                 {idx < STEPS.length - 1 && (
//                   <div style={{ flex:1,height:2,margin:"0 6px",marginBottom:20,background:done?"#059669":"rgba(139,92,246,0.15)",borderRadius:2,minWidth:8 }} />
//                 )}
//               </div>
//             );
//           })}
//         </div>
//       </div>

//       {/* ── Main Content ──────────────────────────────────────────────────── */}
//       <div style={{ flex:1,padding:"32px",maxWidth:1200,width:"100%",margin:"0 auto",boxSizing:"border-box",paddingBottom:100,opacity:animateIn?1:0,transform:animateIn?"translateY(0)":"translateY(20px)",transition:"all 0.5s ease" }}>

//         <div style={{ marginBottom:32,display:"flex",alignItems:"center",gap:14 }}>
//           <div style={{ width:40,height:40,borderRadius:10,background:"linear-gradient(135deg,#7C3AED22,#4F46E522)",border:"1px solid rgba(139,92,246,0.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>📊</div>
//           <div>
//             <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:"#F1F5F9" }}>Fraud Score Report</h1>
//             <p style={{ margin:0,fontSize:13,color:"#6B7280" }}>Step 6 of 6 — Final AI-generated risk assessment · Claim #{scoreData.claim_id}</p>
//           </div>
//         </div>

//         {/* Hero Grid */}
//         <div style={{ display:"grid",gridTemplateColumns:"290px 1fr",gap:24,marginBottom:28 }}>

//           {/* Score Ring */}
//           <div style={{ background:"#13131F",border:`1px solid ${RISK_COLOR}30`,borderRadius:16,padding:"28px 20px",display:"flex",flexDirection:"column",alignItems:"center",position:"relative",overflow:"hidden" }}>
//             <div style={{ position:"absolute",top:-40,left:-40,width:160,height:160,borderRadius:"50%",background:`radial-gradient(circle,${RISK_COLOR}15,transparent)` }} />
//             <div style={{ position:"relative",width:200,height:200,flexShrink:0 }}>
//               <svg viewBox="0 0 200 200" width="200" height="200" style={{ display:"block",transform:"rotate(-90deg)" }}>
//                 <circle cx="100" cy="100" r="88" fill="none" stroke="#1A1A2E" strokeWidth="14" />
//                 <circle cx="100" cy="100" r="88" fill="none" stroke={RISK_COLOR} strokeWidth="14" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDash} style={{ transition:"stroke-dashoffset 1.8s cubic-bezier(0.4,0,0.2,1)",filter:`drop-shadow(0 0 8px ${RISK_COLOR}80)` }} />
//               </svg>
//               <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",pointerEvents:"none" }}>
//                 <div style={{ fontSize:11,color:"#6B7280",textTransform:"uppercase",letterSpacing:1,marginBottom:2 }}>Fraud Score</div>
//                 <div style={{ fontSize:50,fontWeight:800,color:RISK_COLOR,lineHeight:1 }}>{displayScore}</div>
//                 <div style={{ fontSize:12,color:"#6B7280" }}>/ 100</div>
//               </div>
//             </div>
//             <div style={{ marginTop:14,textAlign:"center" }}>
//               <div style={{ display:"inline-block",padding:"6px 18px",borderRadius:20,background:RISK_BG,color:RISK_COLOR,fontWeight:700,fontSize:13,border:`1px solid ${RISK_COLOR}40`,letterSpacing:1 }}>{RISK_LABEL}</div>
//               <div style={{ fontSize:11,color:"#4B5563",marginTop:10 }}>0–25 Low · 26–50 Medium · 51–100 High<br /><span style={{ color:"#374151" }}>Higher score = greater fraud risk</span></div>
//             </div>
//           </div>

//           {/* Claim Info */}
//           <div style={{ background:"#13131F",border:"1px solid rgba(139,92,246,0.15)",borderRadius:16,padding:"28px",display:"flex",flexDirection:"column",gap:20 }}>
//             <div style={{ display:"flex",alignItems:"center",gap:14,paddingBottom:18,borderBottom:"1px solid rgba(139,92,246,0.1)" }}>
//               <div style={{ width:48,height:48,borderRadius:"50%",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,boxShadow:"0 0 16px rgba(124,58,237,0.3)" }}>🏥</div>
//               <div>
//                 <div style={{ fontSize:17,fontWeight:700,color:"#F1F5F9" }}>{scoreData.hospital_name || "N/A"}</div>
//                 <div style={{ fontSize:13,color:"#6B7280" }}>Claim #{scoreData.claim_id} · {scoreData.filename}</div>
//               </div>
//               <div style={{ marginLeft:"auto",textAlign:"right" }}>
//                 <div style={{ fontSize:22,fontWeight:700,color:"#F1F5F9" }}>₹{Number(scoreData.amount).toLocaleString("en-IN")}</div>
//                 <div style={{ fontSize:12,color:"#6B7280" }}>Claim Amount</div>
//               </div>
//             </div>

//             <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12 }}>
//               {[
//                 { label:"GST Result",   value:scoreData.gst_result,   flag:scoreData.gst_result==="Invalid" },
//                 { label:"Tampering",    value:scoreData.tampering_detected?"Detected":"Clean", flag:scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1 },
//                 { label:"Cost Risk",    value:scoreData.cost_result,  flag:["High","Critical"].includes(scoreData.cost_result) },
//                 { label:"Email Status", value:scoreData.email_status, flag:["no response","no_response","failed"].includes((scoreData.email_status||"").toLowerCase()) },
//                 { label:"Fraud Score",  value:`${scoreData.fraud_score} / 100` },
//                 { label:"HR Decision",  value:decision?decision.charAt(0).toUpperCase()+decision.slice(1):"Pending" },
//               ].map(f => (
//                 <div key={f.label} style={{ background:"#0A0A0F",border:`1px solid ${f.flag?"rgba(239,68,68,0.3)":"rgba(139,92,246,0.1)"}`,borderRadius:8,padding:"10px 14px" }}>
//                   <div style={{ fontSize:10,color:"#6B7280",textTransform:"uppercase",letterSpacing:0.8,marginBottom:3 }}>{f.label}</div>
//                   <div style={{ fontSize:14,fontWeight:600,color:f.flag?"#EF4444":"#E2E8F0" }}>{f.value??"N/A"}</div>
//                 </div>
//               ))}
//             </div>

//             <div style={{ background:"rgba(124,58,237,0.07)",border:"1px solid rgba(139,92,246,0.2)",borderRadius:10,padding:"14px 16px",fontSize:13,color:"#CBD5E1",lineHeight:1.7 }}>
//               <span style={{ color:"#A78BFA",fontWeight:600 }}>🤖 AI Suggestion: </span>
//               {scoreData.ai_suggestion}
//             </div>
//           </div>
//         </div>

//         {/* Tabs */}
//         <div style={{ display:"flex",gap:4,marginBottom:20,borderBottom:"1px solid rgba(139,92,246,0.15)" }}>
//           {[{ id:"breakdown",label:"Score Breakdown" },{ id:"recommendations",label:"Recommendations" }].map(tab => (
//             <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ padding:"10px 20px",background:"transparent",border:"none",borderBottom:activeTab===tab.id?"2px solid #7C3AED":"2px solid transparent",color:activeTab===tab.id?"#A78BFA":"#6B7280",fontWeight:activeTab===tab.id?600:400,fontSize:14,cursor:"pointer",transition:"all 0.2s",marginBottom:-1 }}>{tab.label}</button>
//           ))}
//         </div>

//         {/* ── Score Breakdown Tab ───────────────────────────────────────── */}
//         {activeTab === "breakdown" && (
//           <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
//             {(scoreData.score_breakdown || []).map((item, i) => {
//               const penaltyColor  = item.penalty >= 20 ? "#EF4444" : item.penalty >= 10 ? "#F59E0B" : "#34D399";
//               const isEmailRow    = item.label?.toLowerCase().includes("email");
//               const isTamperRow   = item.label?.toLowerCase().includes("tamper");   // ← NEW
//               const emailStatus     = scoreData.email_status || "";
//               const emailStatusLow  = emailStatus.toLowerCase();

//               return (
//                 <div key={item.label + i} style={{ background:"#13131F",border:`1px solid ${item.penalty>0?penaltyColor+"30":"rgba(52,211,153,0.2)"}`,borderRadius:12,padding:"18px 20px",animation:`fadeIn 0.4s ease ${i*0.08}s both` }}>
//                   <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:12 }}>
//                     <span style={{ fontSize:20 }}>{item.icon}</span>
//                     <div style={{ flex:1 }}>
//                       <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8 }}>

//                         <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
//                           <span style={{ fontSize:14,fontWeight:600,color:"#E2E8F0" }}>{item.label}</span>

//                           {/* Email status badge */}
//                           {isEmailRow && (
//                             <span style={{ fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:6,background:emailStatusLow==="confirmed"||emailStatusLow==="sent"?"rgba(52,211,153,0.12)":emailStatusLow==="no response"||emailStatusLow==="no_response"?"rgba(239,68,68,0.12)":"rgba(245,158,11,0.12)",color:emailStatusLow==="confirmed"||emailStatusLow==="sent"?"#34D399":emailStatusLow==="no response"||emailStatusLow==="no_response"?"#EF4444":"#F59E0B",border:`1px solid ${emailStatusLow==="confirmed"||emailStatusLow==="sent"?"rgba(52,211,153,0.3)":emailStatusLow==="no response"||emailStatusLow==="no_response"?"rgba(239,68,68,0.3)":"rgba(245,158,11,0.3)"}` }}>
//                               {emailStatusLow==="confirmed"?"✓ Confirmed":emailStatusLow==="sent"?"📤 Sent — Awaiting":emailStatusLow==="no response"||emailStatusLow==="no_response"?"⚠ No Response":emailStatus||"Pending"}
//                             </span>
//                           )}

//                           {/* ── Tampering status badge — from real DB value ── */}
//                           {isTamperRow && (
//                             <span style={{
//                               fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:6,
//                               background: scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1
//                                 ? "rgba(239,68,68,0.12)" : "rgba(52,211,153,0.12)",
//                               color: scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1
//                                 ? "#EF4444" : "#34D399",
//                               border: `1px solid ${scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1
//                                 ? "rgba(239,68,68,0.3)" : "rgba(52,211,153,0.3)"}`,
//                             }}>
//                               {scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1
//                                 ? "⚠ Tampering Detected" : "✓ Clean"}
//                             </span>
//                           )}
//                         </div>

//                         <div style={{ display:"flex",alignItems:"center",gap:10 }}>
//                           <span style={{ fontSize:11,color:"#4B5563" }}>Weight: {item.weight}%</span>
//                           <span style={{ fontSize:16,fontWeight:800,color:item.penalty===0?"#34D399":penaltyColor }}>
//                             {item.penalty===0?"✓ 0 pts":`+${item.penalty} pts`}
//                           </span>
//                         </div>
//                       </div>
//                       <div style={{ fontSize:12,color:"#6B7280",marginTop:2 }}>{item.detail}</div>
//                     </div>
//                   </div>

//                   {/* Penalty progress bar */}
//                   <div style={{ height:6,background:"#1A1A2E",borderRadius:3,overflow:"hidden" }}>
//                     <div style={{ height:"100%",borderRadius:3,width:scoreAnimated?`${Math.min(100,item.penalty*2)}%`:"0%",background:item.penalty===0?"linear-gradient(90deg,#34D39999,#34D399)":`linear-gradient(90deg,${penaltyColor}99,${penaltyColor})`,boxShadow:`0 0 8px ${item.penalty===0?"#34D39960":penaltyColor+"60"}`,transition:`width 1.2s cubic-bezier(0.4,0,0.2,1) ${i*0.1}s` }} />
//                   </div>

//                   <div style={{ display:"flex",justifyContent:"space-between",marginTop:6,fontSize:11,color:"#4B5563" }}>
//                     <span>Result: <span style={{ color:penaltyColor }}>{item.result}</span></span>
//                     <span style={{ color:item.penalty===0?"#34D399":penaltyColor }}>
//                       {item.penalty===0?"✓ No penalty":`⚠ +${item.penalty} pts fraud penalty`}
//                     </span>
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         )}

//         {/* ── Recommendations Tab ───────────────────────────────────────── */}
//         {activeTab === "recommendations" && (
//           <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
//             {recommendations.map((rec, i) => (
//               <div key={i} style={{ background:"#13131F",border:`1px solid ${priorityColor[rec.priority]}30`,borderLeft:`4px solid ${priorityColor[rec.priority]}`,borderRadius:12,padding:"18px 20px",display:"flex",alignItems:"flex-start",gap:14,animation:`fadeIn 0.4s ease ${i*0.1}s both` }}>
//                 <div style={{ width:32,height:32,borderRadius:8,flexShrink:0,background:priorityBg[rec.priority],display:"flex",alignItems:"center",justifyContent:"center",fontSize:16 }}>
//                   {rec.priority==="high"?"🔴":rec.priority==="medium"?"🟡":"⚪"}
//                 </div>
//                 <div style={{ flex:1 }}>
//                   <span style={{ padding:"2px 10px",borderRadius:10,fontSize:11,fontWeight:700,background:priorityBg[rec.priority],color:priorityColor[rec.priority],textTransform:"uppercase",letterSpacing:0.8,display:"inline-block",marginBottom:8 }}>{rec.priority} priority</span>
//                   <div style={{ fontSize:14,fontWeight:600,color:"#E2E8F0",marginBottom:4 }}>{rec.action}</div>
//                   <div style={{ fontSize:13,color:"#6B7280" }}>{rec.reason}</div>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}

//         {/* ── Decision Panel ───────────────────────────────────────────── */}
//         <div style={{ marginTop:32,background:"#13131F",border:"1px solid rgba(139,92,246,0.2)",borderRadius:16,padding:"28px" }}>
//           <div style={{ fontSize:15,fontWeight:700,color:"#F1F5F9",marginBottom:6 }}>HR Decision</div>

//           {decision ? (
//             <div style={{ display:"flex",alignItems:"center",gap:16,marginTop:8 }}>
//               <div style={{ display:"inline-flex",alignItems:"center",gap:10,padding:"14px 28px",borderRadius:12,background:DECISION_CONFIG[decision]?.bg,border:`2px solid ${DECISION_CONFIG[decision]?.color}`,color:DECISION_CONFIG[decision]?.color,fontWeight:700,fontSize:16 }}>
//                 {DECISION_CONFIG[decision]?.label}
//               </div>
//               <div style={{ fontSize:13,color:"#6B7280" }}>Decision recorded for Claim #{scoreData.claim_id}. Dashboard totals have been updated.</div>
//             </div>
//           ) : (
//             <>
//               <div style={{ fontSize:13,color:"#6B7280",marginBottom:20 }}>
//                 Based on AI analysis (fraud score: {FRAUD_SCORE}/100 — {RISK_LABEL}), select your final decision.<br />
//                 <span style={{ color:"#4B5563",fontSize:12 }}>This will be saved to the database and reflected in the dashboard's Approved / Flagged / Pending counts.</span>
//               </div>
//               <div style={{ display:"flex",gap:14,flexWrap:"wrap" }}>
//                 {[
//                   { id:"approve",label:"✓ Approve Claim",         ...DECISION_CONFIG.approve },
//                   { id:"review", label:"🔍 Send for Manual Review",...DECISION_CONFIG.review  },
//                   { id:"reject", label:"✕ Reject Claim",          ...DECISION_CONFIG.reject  },
//                 ].map(opt => (
//                   <button key={opt.id}
//                     onClick={() => { setPendingDec(opt.id); setShowConfirm(true); }}
//                     style={{ flex:1,minWidth:160,padding:"14px 20px",background:pendingDec===opt.id?opt.bg:"transparent",border:`2px solid ${pendingDec===opt.id?opt.color:opt.border}`,borderRadius:10,color:opt.color,fontWeight:600,fontSize:14,cursor:"pointer",transition:"all 0.2s",boxShadow:pendingDec===opt.id?`0 0 16px ${opt.color}30`:"none" }}
//                     onMouseEnter={e => { e.currentTarget.style.background=opt.bg; }}
//                     onMouseLeave={e => { if(pendingDec!==opt.id)e.currentTarget.style.background="transparent"; }}
//                   >{opt.label}</button>
//                 ))}
//               </div>

//               {showConfirm && pendingDec && !submitted && (
//                 <div style={{ marginTop:20,background:"rgba(124,58,237,0.08)",border:"1px solid rgba(139,92,246,0.25)",borderRadius:10,padding:"16px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12,animation:"fadeIn 0.3s ease" }}>
//                   <div>
//                     <div style={{ fontSize:14,fontWeight:600,color:"#F1F5F9" }}>
//                       Confirm: {pendingDec==="approve"?"Approve":pendingDec==="reject"?"Reject":"Send for Manual Review"} Claim #{scoreData.claim_id}?
//                     </div>
//                     <div style={{ fontSize:12,color:"#6B7280",marginTop:3 }}>This will be logged. Dashboard counts will update on next refresh.</div>
//                   </div>
//                   <div style={{ display:"flex",gap:10 }}>
//                     <button onClick={() => { setShowConfirm(false);setPendingDec(null); }} style={{ padding:"8px 18px",background:"transparent",border:"1px solid rgba(139,92,246,0.3)",borderRadius:8,color:"#6B7280",cursor:"pointer",fontSize:13 }}>Cancel</button>
//                     <button onClick={handleConfirmDecision} disabled={submitting} style={{ padding:"8px 22px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:600,fontSize:13,cursor:submitting?"not-allowed":"pointer",boxShadow:"0 0 14px rgba(124,58,237,0.4)",opacity:submitting?0.7:1 }}>
//                       {submitting?"Saving…":"Confirm & Submit"}
//                     </button>
//                   </div>
//                 </div>
//               )}
//             </>
//           )}

//           {submitted && (
//             <div style={{ marginTop:20,background:"rgba(52,211,153,0.1)",border:"1px solid rgba(52,211,153,0.3)",borderRadius:10,padding:"14px 20px",textAlign:"center",color:"#34D399",fontWeight:600,fontSize:14,animation:"fadeIn 0.3s ease" }}>
//               ✓ Decision saved — redirecting to dashboard…
//             </div>
//           )}
//         </div>
//       </div>

//       {/* ── Bottom Bar ────────────────────────────────────────────────────── */}
//       <div style={{ position:"sticky",bottom:0,background:"#0F0F1A",borderTop:"1px solid rgba(139,92,246,0.2)",padding:"16px 32px",display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:50,flexShrink:0 }}>
//         <div style={{ display:"flex",alignItems:"center",gap:10 }}>
//           <div style={{ width:8,height:8,borderRadius:"50%",background:RISK_COLOR,boxShadow:`0 0 8px ${RISK_COLOR}80` }} />
//           <span style={{ fontSize:13,color:"#6B7280" }}>
//             Fraud Score: <span style={{ color:RISK_COLOR,fontWeight:700 }}>{FRAUD_SCORE}/100</span> — {RISK_LABEL} · Verification complete
//           </span>
//         </div>
//         <div style={{ display:"flex",gap:12 }}>
//           <button onClick={() => navigate("/dashboard")} style={{ padding:"10px 24px",background:"transparent",border:"1px solid rgba(139,92,246,0.3)",color:"#6B7280",borderRadius:8,cursor:"pointer",fontSize:14,fontWeight:500 }}>← Back to Dashboard</button>
//           <button onClick={handleDownloadPDF} style={{ padding:"10px 24px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:600,fontSize:14,cursor:"pointer",boxShadow:"0 0 20px rgba(124,58,237,0.4)" }}>⬇ Download PDF</button>
//         </div>
//       </div>

//       <style>{`
//         @keyframes spin   { to { transform: rotate(360deg); } }
//         @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
//       `}</style>
//     </div>
//   );
// }


import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useClaim } from "../context/ClaimContext";
import { getFraudScore, getToken } from "../services/api";

const BASE_URL = "http://localhost:8000";

const STEPS = [
  { id: 1, label: "Document Upload",     path: "/claim/upload" },
  { id: 2, label: "OCR & Email",         path: "/claim/ocr-email" },
  { id: 3, label: "GST Validation",      path: "/claim/gst-validation" },
  { id: 4, label: "Cost Intelligence",   path: "/claim/cost" },
  { id: 5, label: "Tampering Detection", path: "/claim/tampering" },
  { id: 6, label: "Fraud Score",         path: "/claim/fraud-score" },
];

const DECISION_CONFIG = {
  approve: { label: "✓ Approved",       color: "#34D399", bg: "rgba(52,211,153,0.12)",  border: "rgba(52,211,153,0.3)"  },
  review:  { label: "🔍 Manual Review", color: "#F59E0B", bg: "rgba(245,158,11,0.12)",  border: "rgba(245,158,11,0.3)"  },
  reject:  { label: "✕ Rejected",       color: "#EF4444", bg: "rgba(239,68,68,0.12)",   border: "rgba(239,68,68,0.3)"   },
};

function emailStatusToBreakdown(emailStatus) {
  const status = (emailStatus || "").toLowerCase();
  if (status === "confirmed" || status === "sent") {
    return { icon: "📧", label: "Email Verification", penalty: 0,  result: emailStatus, detail: "Employee confirmed the claim via email — no penalty applied.", weight: 15 };
  }
  if (status === "no response" || status === "no_response") {
    return { icon: "📧", label: "Email Verification", penalty: 20, result: "No Response", detail: "Employee did not respond to the verification email within the deadline.", weight: 15 };
  }
  if (status === "pending") {
    return { icon: "📧", label: "Email Verification", penalty: 10, result: "Pending", detail: "Verification email sent but no response received yet.", weight: 15 };
  }
  return { icon: "📧", label: "Email Verification", penalty: 0, result: emailStatus || "Unknown", detail: "Email verification status could not be determined.", weight: 15 };
}

function tamperingToBreakdown(data) {
  const scoreAdded = Number(data.tampering_score_added ?? 0);
  const detected   = data.tampering_detected;
  const isDetected = detected === true || detected === "true" || detected === 1;
  const riskLevel  = (data.tampering_risk_level || data.risk_level || "Low");
  const result = isDetected ? `Tampering Detected — ${riskLevel} Risk` : "Clean — No Tampering Detected";
  const detail = isDetected
    ? `Forensic analysis flagged document anomalies (${riskLevel.toLowerCase()} severity). +${scoreAdded} pts added to fraud score.`
    : "All forensic checks passed — metadata, fonts, pixel analysis, hash and ELA were clean.";
  return { icon: "🔍", label: "Tampering Detection", penalty: scoreAdded, result, detail, weight: 25 };
}

export default function FraudScore() {
  const navigate                  = useNavigate();
  const { claimData, updateMany } = useClaim();

  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState(null);
  const [scoreData,     setScoreData]     = useState(null);
  const [animateIn,     setAnimateIn]     = useState(false);
  const [scoreAnimated, setScoreAnimated] = useState(false);
  const [displayScore,  setDisplayScore]  = useState(0);
  const [activeTab,     setActiveTab]     = useState("breakdown");
  const [decision,      setDecision]      = useState(null);
  const [pendingDec,    setPendingDec]    = useState(null);
  const [showConfirm,   setShowConfirm]   = useState(false);
  const [submitting,    setSubmitting]    = useState(false);
  const [submitted,     setSubmitted]     = useState(false);
  const animRef = useRef(null);

  useEffect(() => {
    const fetchScore = async () => {
      const claimId = claimData.claim_id;
      if (!claimId) { setError("No claim ID found. Please restart the verification flow."); setLoading(false); return; }
      try {
        const res  = await fetch(`${BASE_URL}/score/${claimId}`, { headers: { Authorization: `Bearer ${getToken()}` } });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to fetch fraud score");
        if (!Array.isArray(data.score_breakdown)) data.score_breakdown = [];
        const emailIdx = data.score_breakdown.findIndex(r => r.label?.toLowerCase().includes("email"));
        const correctEmailRow = emailStatusToBreakdown(data.email_status);
        if (emailIdx !== -1) { data.score_breakdown[emailIdx] = { ...data.score_breakdown[emailIdx], ...correctEmailRow }; }
        else { data.score_breakdown.push(correctEmailRow); }
        const tamperingIdx = data.score_breakdown.findIndex(r => r.label?.toLowerCase().includes("tamper"));
        const correctTamperingRow = tamperingToBreakdown(data);
        if (tamperingIdx !== -1) { data.score_breakdown[tamperingIdx] = { ...data.score_breakdown[tamperingIdx], ...correctTamperingRow }; }
        else {
          const insertBefore = data.score_breakdown.findIndex(r => r.label?.toLowerCase().includes("email"));
          if (insertBefore !== -1) { data.score_breakdown.splice(insertBefore, 0, correctTamperingRow); }
          else { data.score_breakdown.push(correctTamperingRow); }
        }
        setScoreData(data); setDecision(data.decision || null);
        updateMany({ fraud_score: data.fraud_score, risk_level: data.risk_level, gst_result: data.gst_result, cost_result: data.cost_result, email_status: data.email_status });
      } catch (err) { setError(err.message || "Could not load score data."); }
      finally { setLoading(false); }
    };
    fetchScore();
  }, [claimData.claim_id]);

  useEffect(() => {
    if (!scoreData) return;
    setTimeout(() => setAnimateIn(true), 100);
    setTimeout(() => {
      setScoreAnimated(true);
      const target = scoreData.fraud_score; let current = 0;
      const step = () => { current += 1.2; if (current >= target) { setDisplayScore(target); return; } setDisplayScore(Math.round(current)); animRef.current = requestAnimationFrame(step); };
      animRef.current = requestAnimationFrame(step);
    }, 600);
    return () => cancelAnimationFrame(animRef.current);
  }, [scoreData]);

  const FRAUD_SCORE = scoreData?.fraud_score ?? 0;
  const RISK_LABEL  = scoreData?.risk_label  ?? "UNKNOWN";
  const RISK_LEVEL  = FRAUD_SCORE <= 25 ? "low" : FRAUD_SCORE <= 50 ? "medium" : "high";
  const RISK_COLOR  = { low: "#34D399", medium: "#F59E0B", high: "#EF4444" }[RISK_LEVEL];
  const RISK_BG     = { low: "rgba(52,211,153,0.12)", medium: "rgba(245,158,11,0.12)", high: "rgba(239,68,68,0.12)" }[RISK_LEVEL];
  const circumference = 2 * Math.PI * 88;
  const strokeDash    = scoreAnimated ? circumference - (displayScore / 100) * circumference : circumference;
  const priorityColor = { high: "#EF4444", medium: "#F59E0B", low: "#6B7280" };
  const priorityBg    = { high: "rgba(239,68,68,0.1)", medium: "rgba(245,158,11,0.1)", low: "rgba(107,114,128,0.1)" };

  const buildRecommendations = (breakdown) => {
    const recs = [];
    breakdown?.forEach(item => {
      if (item.penalty >= 20) recs.push({ priority: "high",   action: `Investigate ${item.label}`, reason: item.detail });
      else if (item.penalty >= 10) recs.push({ priority: "medium", action: `Review ${item.label}`, reason: item.detail });
    });
    if (recs.length === 0) recs.push({ priority: "low", action: "Standard processing", reason: "All verification layers passed. Proceed with normal approval workflow." });
    return recs;
  };

  const handleConfirmDecision = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`${BASE_URL}/score/${scoreData.claim_id}/decision`, {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ decision: pendingDec }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.detail || "Failed to save decision"); }
      setDecision(pendingDec);
    } catch (e) { console.error("Decision save failed:", e); }
    finally { setSubmitting(false); setSubmitted(true); setShowConfirm(false); setPendingDec(null); setTimeout(() => navigate("/dashboard"), 1400); }
  };

  // ── PDF Download ──────────────────────────────────────────────────────────
  const handleDownloadPDF = async () => {
    if (!scoreData) return;
    if (!window.jspdf) {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        s.onload = resolve; s.onerror = reject; document.head.appendChild(s);
      });
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const d   = scoreData;
    const ts  = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    const pw  = doc.internal.pageSize.getWidth();
    let   y   = 18;

    const addLine    = (text, opts = {}) => { const { size=11,bold=false,color=[17,24,39],indent=14,gap=6 }=opts; doc.setFontSize(size);doc.setFont("helvetica",bold?"bold":"normal");doc.setTextColor(...color);doc.text(String(text),indent,y);y+=gap; };
    const addSection = (title) => { y+=4;doc.setFillColor(243,244,246);doc.rect(10,y-5,pw-20,9,"F");addLine(title,{bold:true,size:12,color:[55,65,81],gap:8});y+=1; };
    const addKeyVal  = (key,val,highlight=false) => { doc.setFontSize(10);doc.setFont("helvetica","bold");doc.setTextColor(107,114,128);doc.text(key+":",14,y);doc.setFont("helvetica","normal");doc.setTextColor(...(highlight?[220,38,38]:[17,24,39]));doc.text(String(val??"N/A"),60,y);y+=6; };
    const safe       = (str) => String(str??"").replace(/₹/g,"Rs.").replace(/[^\x00-\x7E\u00A0-\u00FF]/g,"").trim();

    // Header
    doc.setFillColor(124,58,237);doc.rect(0,0,pw,22,"F");
    doc.setFontSize(16);doc.setFont("helvetica","bold");doc.setTextColor(255,255,255);
    doc.text("FraudShield - Fraud Score Report",14,14);
    doc.setFontSize(9);doc.setFont("helvetica","normal");
    doc.text(`Generated: ${ts} IST`,pw-14,14,{align:"right"});
    y=30;

    // Fraud score hero
    const scoreColor = FRAUD_SCORE<=25?[5,150,105]:FRAUD_SCORE<=50?[217,119,6]:[220,38,38];
    doc.setFontSize(48);doc.setFont("helvetica","bold");doc.setTextColor(...scoreColor);
    doc.text(String(d.fraud_score),14,y+16);
    doc.setFontSize(11);doc.setFont("helvetica","normal");doc.setTextColor(107,114,128);
    doc.text("/ 100  Fraud Score",40,y+8);
    doc.setFontSize(13);doc.setFont("helvetica","bold");doc.setTextColor(...scoreColor);
    doc.text(d.risk_label,40,y+18);
    doc.setFontSize(9);doc.setFont("helvetica","normal");doc.setTextColor(107,114,128);
    doc.text("Higher score = higher fraud risk  |  0-25 Low | 26-50 Medium | 51-100 High",14,y+28);
    y+=38;

    // Claim Details
    addSection("Claim Details");
    addKeyVal("Claim ID",d.claim_id);addKeyVal("Hospital",d.hospital_name);
    addKeyVal("Amount",`Rs.${Number(d.amount).toLocaleString("en-IN")}`);addKeyVal("Filename",d.filename);
    addKeyVal("GST Result",d.gst_result,d.gst_result==="Invalid");
    addKeyVal("Tampering",d.tampering_detected?"Detected":"Clean",d.tampering_detected);
    addKeyVal("Cost Risk",d.cost_result,["High","Critical"].includes(d.cost_result));
    addKeyVal("Email Status",d.email_status,d.email_status!=="Confirmed"&&d.email_status!=="Sent");
    addKeyVal("HR Decision",d.decision?d.decision.toUpperCase():"Pending");

    // Score Breakdown
    addSection("Score Breakdown (Penalty Points per Layer)");
    (d.score_breakdown||[]).forEach(item=>{
      const col=item.penalty>=20?[220,38,38]:item.penalty>=10?[217,119,6]:[5,150,105];
      doc.setFontSize(10);doc.setFont("helvetica","bold");doc.setTextColor(17,24,39);
      doc.text(safe(item.label),14,y);
      doc.setFont("helvetica","normal");doc.setTextColor(...col);
      doc.text(`+${item.penalty} pts`,pw-14,y,{align:"right"});
      doc.setTextColor(107,114,128);doc.setFontSize(9);
      doc.text(safe(item.detail),14,y+5);y+=13;
    });

    // AI Suggestion
    addSection("AI Suggestion");
    doc.setFontSize(10);doc.setFont("helvetica","normal");doc.setTextColor(17,24,39);
    const lines=doc.splitTextToSize(safe(d.ai_suggestion),pw-28);
    doc.text(lines,14,y);y+=lines.length*5+4;

    // ── Recommendations ───────────────────────────────────────────────────────
    const recs = buildRecommendations(d.score_breakdown);
    addSection("Recommendations");

    // ── Priority range legend — mirrors the fraud-score range at the top ─────
    // Three pill boxes: LOW | MEDIUM | HIGH with colour coding + penalty range
    const legendBoxes = [
      { label: "LOW PRIORITY",    range: "0 – 9 pts penalty",   rgb: [5,150,105]  },
      { label: "MEDIUM PRIORITY", range: "10 – 19 pts penalty", rgb: [217,119,6]  },
      { label: "HIGH PRIORITY",   range: "20+ pts penalty",     rgb: [220,38,38]  },
    ];
    const boxW = (pw - 28 - 8) / 3;   // three equal widths, 4 mm gaps
    const boxH = 15;
    legendBoxes.forEach((box, i) => {
      const bx = 14 + i * (boxW + 4);
      const by = y;
      // tinted background rect
      doc.setDrawColor(...box.rgb);
      doc.setFillColor(...box.rgb);
      doc.setLineWidth(0.3);
      // draw a filled rounded rect at low opacity by layering two rects
      doc.setFillColor(240, 240, 240);             // neutral base
      doc.roundedRect(bx, by, boxW, boxH, 2, 2, "F");
      doc.setFillColor(...box.rgb);
      doc.setGState(new doc.GState({ opacity: 0.12 }));
      doc.roundedRect(bx, by, boxW, boxH, 2, 2, "F");
      doc.setGState(new doc.GState({ opacity: 1 }));
      doc.roundedRect(bx, by, boxW, boxH, 2, 2, "D");   // border
      // label
      doc.setFontSize(8); doc.setFont("helvetica","bold"); doc.setTextColor(...box.rgb);
      doc.text(box.label, bx + boxW/2, by + 6, { align: "center" });
      // range sub-text
      doc.setFontSize(7.5); doc.setFont("helvetica","normal"); doc.setTextColor(80,80,80);
      doc.text(box.range, bx + boxW/2, by + 11.5, { align: "center" });
    });
    y += boxH + 3;

    // Explanatory caption — same style as the fraud-score range caption
    doc.setFontSize(8); doc.setFont("helvetica","normal"); doc.setTextColor(140,140,140);
    doc.text("Priority is based on penalty points contributed by each verification layer.", 14, y);
    y += 7;

    // Individual recommendation rows
    recs.forEach(rec => {
      const col = rec.priority==="high"?[220,38,38]:rec.priority==="medium"?[217,119,6]:[107,114,128];
      doc.setFontSize(9);doc.setFont("helvetica","bold");doc.setTextColor(...col);
      doc.text(rec.priority.toUpperCase(),14,y);
      doc.setFont("helvetica","bold");doc.setTextColor(17,24,39);doc.setFontSize(10);
      doc.text(safe(rec.action),14,y+5);
      doc.setFont("helvetica","normal");doc.setTextColor(107,114,128);doc.setFontSize(9);
      const rlines=doc.splitTextToSize(safe(rec.reason),pw-28);
      doc.text(rlines,14,y+10);y+=10+rlines.length*4.5+4;
    });

    // Footer
    const pageCount=doc.internal.getNumberOfPages();
    for(let i=1;i<=pageCount;i++){
      doc.setPage(i);doc.setFontSize(8);doc.setTextColor(156,163,175);
      doc.text("Auto-generated by FraudShield AI - Confidential",14,290);
      doc.text(`Page ${i} of ${pageCount}`,pw-14,290,{align:"right"});
    }
    doc.save(`FraudScore_Claim_${d.claim_id}.pdf`);
  };

  // ── Loading / Error ───────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ minHeight:"100vh",background:"#0A0A0F",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,fontFamily:"'Inter',sans-serif" }}>
      <div style={{ width:44,height:44,border:"3px solid rgba(139,92,246,0.2)",borderTopColor:"#7C3AED",borderRadius:"50%",animation:"spin 0.9s linear infinite" }} />
      <div style={{ color:"#6B7280",fontSize:14 }}>Loading fraud score…</div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error) return (
    <div style={{ minHeight:"100vh",background:"#0A0A0F",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,padding:32,textAlign:"center",fontFamily:"'Inter',sans-serif" }}>
      <div style={{ fontSize:40 }}>⚠️</div>
      <div style={{ fontSize:18,fontWeight:600,color:"#EF4444" }}>Could not load score</div>
      <div style={{ color:"#6B7280",fontSize:14,maxWidth:400 }}>{error}</div>
      <button onClick={() => navigate("/dashboard")} style={{ marginTop:8,padding:"10px 24px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:600,cursor:"pointer",fontSize:14 }}>← Go to Dashboard</button>
    </div>
  );

  const recommendations = buildRecommendations(scoreData.score_breakdown);

  return (
    <div style={{ minHeight:"100vh",background:"#0A0A0F",color:"#E2E8F0",fontFamily:"'Inter',sans-serif",display:"flex",flexDirection:"column",overflowY:"auto" }}>

      {/* Top Nav */}
      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 32px",borderBottom:"1px solid rgba(139,92,246,0.15)",background:"#0F0F1A",position:"sticky",top:0,zIndex:100 }}>
        <button onClick={() => navigate("/dashboard")} style={{ display:"flex",alignItems:"center",gap:8,background:"transparent",border:"1px solid rgba(139,92,246,0.3)",color:"#A78BFA",padding:"8px 16px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:500 }}>← Dashboard</button>
        <span style={{ fontWeight:700,fontSize:18,letterSpacing:"-0.5px" }}>Fraud<span style={{ color:"#8B5CF6" }}>Shield</span></span>
        <span style={{ color:"#6B7280",fontSize:13 }}>Claim Verification Flow</span>
      </div>

      {/* Stepper */}
      <div style={{ background:"#0F0F1A",borderBottom:"1px solid rgba(139,92,246,0.1)",overflowX:"auto",scrollbarWidth:"none",flexShrink:0 }}>
        <div style={{ display:"flex",alignItems:"center",padding:"16px 32px",width:"100%",boxSizing:"border-box" }}>
          {STEPS.map((step, idx) => {
            const done=step.id<6, current=step.id===6;
            return (
              <div key={step.id} style={{ display:"flex",alignItems:"center",flex:1,minWidth:0 }}>
                <div onClick={() => navigate(step.path)} style={{ display:"flex",flexDirection:"column",alignItems:"center",cursor:"pointer",gap:5,flexShrink:0 }}>
                  <div style={{ width:32,height:32,borderRadius:"50%",background:done?"#059669":current?"linear-gradient(135deg,#7C3AED,#4F46E5)":"#1A1A2E",border:current?"2px solid #8B5CF6":done?"2px solid #059669":"2px solid #2D2D4E",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:done||current?"#fff":"#4B5563",boxShadow:current?"0 0 14px rgba(124,58,237,0.5)":"none" }}>{done?"✓":step.id}</div>
                  <span style={{ fontSize:10,fontWeight:current?600:400,color:current?"#A78BFA":done?"#34D399":"#4B5563",whiteSpace:"nowrap",maxWidth:90,textAlign:"center",overflow:"hidden",textOverflow:"ellipsis" }}>{step.label}</span>
                </div>
                {idx<STEPS.length-1&&<div style={{ flex:1,height:2,margin:"0 6px",marginBottom:20,background:done?"#059669":"rgba(139,92,246,0.15)",borderRadius:2,minWidth:8 }}/>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main */}
      <div style={{ flex:1,padding:"32px",maxWidth:1200,width:"100%",margin:"0 auto",boxSizing:"border-box",paddingBottom:100,opacity:animateIn?1:0,transform:animateIn?"translateY(0)":"translateY(20px)",transition:"all 0.5s ease" }}>
        <div style={{ marginBottom:32,display:"flex",alignItems:"center",gap:14 }}>
          <div style={{ width:40,height:40,borderRadius:10,background:"linear-gradient(135deg,#7C3AED22,#4F46E522)",border:"1px solid rgba(139,92,246,0.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>📊</div>
          <div>
            <h1 style={{ margin:0,fontSize:22,fontWeight:700,color:"#F1F5F9" }}>Fraud Score Report</h1>
            <p style={{ margin:0,fontSize:13,color:"#6B7280" }}>Step 6 of 6 — Final AI-generated risk assessment · Claim #{scoreData.claim_id}</p>
          </div>
        </div>

        {/* Hero Grid */}
        <div style={{ display:"grid",gridTemplateColumns:"290px 1fr",gap:24,marginBottom:28 }}>
          <div style={{ background:"#13131F",border:`1px solid ${RISK_COLOR}30`,borderRadius:16,padding:"28px 20px",display:"flex",flexDirection:"column",alignItems:"center",position:"relative",overflow:"hidden" }}>
            <div style={{ position:"absolute",top:-40,left:-40,width:160,height:160,borderRadius:"50%",background:`radial-gradient(circle,${RISK_COLOR}15,transparent)` }}/>
            <div style={{ position:"relative",width:200,height:200,flexShrink:0 }}>
              <svg viewBox="0 0 200 200" width="200" height="200" style={{ display:"block",transform:"rotate(-90deg)" }}>
                <circle cx="100" cy="100" r="88" fill="none" stroke="#1A1A2E" strokeWidth="14"/>
                <circle cx="100" cy="100" r="88" fill="none" stroke={RISK_COLOR} strokeWidth="14" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDash} style={{ transition:"stroke-dashoffset 1.8s cubic-bezier(0.4,0,0.2,1)",filter:`drop-shadow(0 0 8px ${RISK_COLOR}80)` }}/>
              </svg>
              <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",pointerEvents:"none" }}>
                <div style={{ fontSize:11,color:"#6B7280",textTransform:"uppercase",letterSpacing:1,marginBottom:2 }}>Fraud Score</div>
                <div style={{ fontSize:50,fontWeight:800,color:RISK_COLOR,lineHeight:1 }}>{displayScore}</div>
                <div style={{ fontSize:12,color:"#6B7280" }}>/ 100</div>
              </div>
            </div>
            <div style={{ marginTop:14,textAlign:"center" }}>
              <div style={{ display:"inline-block",padding:"6px 18px",borderRadius:20,background:RISK_BG,color:RISK_COLOR,fontWeight:700,fontSize:13,border:`1px solid ${RISK_COLOR}40`,letterSpacing:1 }}>{RISK_LABEL}</div>
              <div style={{ fontSize:11,color:"#4B5563",marginTop:10 }}>0–25 Low · 26–50 Medium · 51–100 High<br/><span style={{ color:"#374151" }}>Higher score = greater fraud risk</span></div>
            </div>
          </div>

          <div style={{ background:"#13131F",border:"1px solid rgba(139,92,246,0.15)",borderRadius:16,padding:"28px",display:"flex",flexDirection:"column",gap:20 }}>
            <div style={{ display:"flex",alignItems:"center",gap:14,paddingBottom:18,borderBottom:"1px solid rgba(139,92,246,0.1)" }}>
              <div style={{ width:48,height:48,borderRadius:"50%",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,boxShadow:"0 0 16px rgba(124,58,237,0.3)" }}>🏥</div>
              <div>
                <div style={{ fontSize:17,fontWeight:700,color:"#F1F5F9" }}>{scoreData.hospital_name||"N/A"}</div>
                <div style={{ fontSize:13,color:"#6B7280" }}>Claim #{scoreData.claim_id} · {scoreData.filename}</div>
              </div>
              <div style={{ marginLeft:"auto",textAlign:"right" }}>
                <div style={{ fontSize:22,fontWeight:700,color:"#F1F5F9" }}>₹{Number(scoreData.amount).toLocaleString("en-IN")}</div>
                <div style={{ fontSize:12,color:"#6B7280" }}>Claim Amount</div>
              </div>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12 }}>
              {[
                { label:"GST Result",   value:scoreData.gst_result,   flag:scoreData.gst_result==="Invalid" },
                { label:"Tampering",    value:scoreData.tampering_detected?"Detected":"Clean", flag:scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1 },
                { label:"Cost Risk",    value:scoreData.cost_result,  flag:["High","Critical"].includes(scoreData.cost_result) },
                { label:"Email Status", value:scoreData.email_status, flag:["no response","no_response","failed"].includes((scoreData.email_status||"").toLowerCase()) },
                { label:"Fraud Score",  value:`${scoreData.fraud_score} / 100` },
                { label:"HR Decision",  value:decision?decision.charAt(0).toUpperCase()+decision.slice(1):"Pending" },
              ].map(f=>(
                <div key={f.label} style={{ background:"#0A0A0F",border:`1px solid ${f.flag?"rgba(239,68,68,0.3)":"rgba(139,92,246,0.1)"}`,borderRadius:8,padding:"10px 14px" }}>
                  <div style={{ fontSize:10,color:"#6B7280",textTransform:"uppercase",letterSpacing:0.8,marginBottom:3 }}>{f.label}</div>
                  <div style={{ fontSize:14,fontWeight:600,color:f.flag?"#EF4444":"#E2E8F0" }}>{f.value??"N/A"}</div>
                </div>
              ))}
            </div>
            <div style={{ background:"rgba(124,58,237,0.07)",border:"1px solid rgba(139,92,246,0.2)",borderRadius:10,padding:"14px 16px",fontSize:13,color:"#CBD5E1",lineHeight:1.7 }}>
              <span style={{ color:"#A78BFA",fontWeight:600 }}>🤖 AI Suggestion: </span>{scoreData.ai_suggestion}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex",gap:4,marginBottom:20,borderBottom:"1px solid rgba(139,92,246,0.15)" }}>
          {[{ id:"breakdown",label:"Score Breakdown" },{ id:"recommendations",label:"Recommendations" }].map(tab=>(
            <button key={tab.id} onClick={()=>setActiveTab(tab.id)} style={{ padding:"10px 20px",background:"transparent",border:"none",borderBottom:activeTab===tab.id?"2px solid #7C3AED":"2px solid transparent",color:activeTab===tab.id?"#A78BFA":"#6B7280",fontWeight:activeTab===tab.id?600:400,fontSize:14,cursor:"pointer",transition:"all 0.2s",marginBottom:-1 }}>{tab.label}</button>
          ))}
        </div>

        {activeTab==="breakdown"&&(
          <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
            {(scoreData.score_breakdown||[]).map((item,i)=>{
              const penaltyColor=item.penalty>=20?"#EF4444":item.penalty>=10?"#F59E0B":"#34D399";
              const isEmailRow=item.label?.toLowerCase().includes("email");
              const isTamperRow=item.label?.toLowerCase().includes("tamper");
              const emailStatus=scoreData.email_status||""; const emailStatusLow=emailStatus.toLowerCase();
              return(
                <div key={item.label+i} style={{ background:"#13131F",border:`1px solid ${item.penalty>0?penaltyColor+"30":"rgba(52,211,153,0.2)"}`,borderRadius:12,padding:"18px 20px",animation:`fadeIn 0.4s ease ${i*0.08}s both` }}>
                  <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:12 }}>
                    <span style={{ fontSize:20 }}>{item.icon}</span>
                    <div style={{ flex:1 }}>
                      <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8 }}>
                        <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
                          <span style={{ fontSize:14,fontWeight:600,color:"#E2E8F0" }}>{item.label}</span>
                          {isEmailRow&&<span style={{ fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:6,background:emailStatusLow==="confirmed"||emailStatusLow==="sent"?"rgba(52,211,153,0.12)":emailStatusLow==="no response"||emailStatusLow==="no_response"?"rgba(239,68,68,0.12)":"rgba(245,158,11,0.12)",color:emailStatusLow==="confirmed"||emailStatusLow==="sent"?"#34D399":emailStatusLow==="no response"||emailStatusLow==="no_response"?"#EF4444":"#F59E0B",border:`1px solid ${emailStatusLow==="confirmed"||emailStatusLow==="sent"?"rgba(52,211,153,0.3)":emailStatusLow==="no response"||emailStatusLow==="no_response"?"rgba(239,68,68,0.3)":"rgba(245,158,11,0.3)"}`}}>{emailStatusLow==="confirmed"?"✓ Confirmed":emailStatusLow==="sent"?"📤 Sent — Awaiting":emailStatusLow==="no response"||emailStatusLow==="no_response"?"⚠ No Response":emailStatus||"Pending"}</span>}
                          {isTamperRow&&<span style={{ fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:6,background:scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1?"rgba(239,68,68,0.12)":"rgba(52,211,153,0.12)",color:scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1?"#EF4444":"#34D399",border:`1px solid ${scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1?"rgba(239,68,68,0.3)":"rgba(52,211,153,0.3)"}`}}>{scoreData.tampering_detected===true||scoreData.tampering_detected==="true"||scoreData.tampering_detected===1?"⚠ Tampering Detected":"✓ Clean"}</span>}
                        </div>
                        <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                          <span style={{ fontSize:11,color:"#4B5563" }}>Weight: {item.weight}%</span>
                          <span style={{ fontSize:16,fontWeight:800,color:item.penalty===0?"#34D399":penaltyColor }}>{item.penalty===0?"✓ 0 pts":`+${item.penalty} pts`}</span>
                        </div>
                      </div>
                      <div style={{ fontSize:12,color:"#6B7280",marginTop:2 }}>{item.detail}</div>
                    </div>
                  </div>
                  <div style={{ height:6,background:"#1A1A2E",borderRadius:3,overflow:"hidden" }}>
                    <div style={{ height:"100%",borderRadius:3,width:scoreAnimated?`${Math.min(100,item.penalty*2)}%`:"0%",background:item.penalty===0?"linear-gradient(90deg,#34D39999,#34D399)":`linear-gradient(90deg,${penaltyColor}99,${penaltyColor})`,boxShadow:`0 0 8px ${item.penalty===0?"#34D39960":penaltyColor+"60"}`,transition:`width 1.2s cubic-bezier(0.4,0,0.2,1) ${i*0.1}s` }}/>
                  </div>
                  <div style={{ display:"flex",justifyContent:"space-between",marginTop:6,fontSize:11,color:"#4B5563" }}>
                    <span>Result: <span style={{ color:penaltyColor }}>{item.result}</span></span>
                    <span style={{ color:item.penalty===0?"#34D399":penaltyColor }}>{item.penalty===0?"✓ No penalty":`⚠ +${item.penalty} pts fraud penalty`}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab==="recommendations"&&(
          <div style={{ display:"flex",flexDirection:"column",gap:14 }}>
            {recommendations.map((rec,i)=>(
              <div key={i} style={{ background:"#13131F",border:`1px solid ${priorityColor[rec.priority]}30`,borderLeft:`4px solid ${priorityColor[rec.priority]}`,borderRadius:12,padding:"18px 20px",display:"flex",alignItems:"flex-start",gap:14,animation:`fadeIn 0.4s ease ${i*0.1}s both` }}>
                <div style={{ width:32,height:32,borderRadius:8,flexShrink:0,background:priorityBg[rec.priority],display:"flex",alignItems:"center",justifyContent:"center",fontSize:16 }}>{rec.priority==="high"?"🔴":rec.priority==="medium"?"🟡":"⚪"}</div>
                <div style={{ flex:1 }}>
                  <span style={{ padding:"2px 10px",borderRadius:10,fontSize:11,fontWeight:700,background:priorityBg[rec.priority],color:priorityColor[rec.priority],textTransform:"uppercase",letterSpacing:0.8,display:"inline-block",marginBottom:8 }}>{rec.priority} priority</span>
                  <div style={{ fontSize:14,fontWeight:600,color:"#E2E8F0",marginBottom:4 }}>{rec.action}</div>
                  <div style={{ fontSize:13,color:"#6B7280" }}>{rec.reason}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Decision Panel */}
        <div style={{ marginTop:32,background:"#13131F",border:"1px solid rgba(139,92,246,0.2)",borderRadius:16,padding:"28px" }}>
          <div style={{ fontSize:15,fontWeight:700,color:"#F1F5F9",marginBottom:6 }}>HR Decision</div>
          {decision?(
            <div style={{ display:"flex",alignItems:"center",gap:16,marginTop:8 }}>
              <div style={{ display:"inline-flex",alignItems:"center",gap:10,padding:"14px 28px",borderRadius:12,background:DECISION_CONFIG[decision]?.bg,border:`2px solid ${DECISION_CONFIG[decision]?.color}`,color:DECISION_CONFIG[decision]?.color,fontWeight:700,fontSize:16 }}>{DECISION_CONFIG[decision]?.label}</div>
              <div style={{ fontSize:13,color:"#6B7280" }}>Decision recorded for Claim #{scoreData.claim_id}. Dashboard totals have been updated.</div>
            </div>
          ):(
            <>
              <div style={{ fontSize:13,color:"#6B7280",marginBottom:20 }}>Based on AI analysis (fraud score: {FRAUD_SCORE}/100 — {RISK_LABEL}), select your final decision.<br/><span style={{ color:"#4B5563",fontSize:12 }}>This will be saved to the database and reflected in the dashboard's Approved / Flagged / Pending counts.</span></div>
              <div style={{ display:"flex",gap:14,flexWrap:"wrap" }}>
                {[{ id:"approve",label:"✓ Approve Claim",...DECISION_CONFIG.approve },{ id:"review",label:"🔍 Send for Manual Review",...DECISION_CONFIG.review },{ id:"reject",label:"✕ Reject Claim",...DECISION_CONFIG.reject }].map(opt=>(
                  <button key={opt.id} onClick={()=>{setPendingDec(opt.id);setShowConfirm(true);}} style={{ flex:1,minWidth:160,padding:"14px 20px",background:pendingDec===opt.id?opt.bg:"transparent",border:`2px solid ${pendingDec===opt.id?opt.color:opt.border}`,borderRadius:10,color:opt.color,fontWeight:600,fontSize:14,cursor:"pointer",transition:"all 0.2s",boxShadow:pendingDec===opt.id?`0 0 16px ${opt.color}30`:"none" }} onMouseEnter={e=>{e.currentTarget.style.background=opt.bg;}} onMouseLeave={e=>{if(pendingDec!==opt.id)e.currentTarget.style.background="transparent";}}>{opt.label}</button>
                ))}
              </div>
              {showConfirm&&pendingDec&&!submitted&&(
                <div style={{ marginTop:20,background:"rgba(124,58,237,0.08)",border:"1px solid rgba(139,92,246,0.25)",borderRadius:10,padding:"16px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12,animation:"fadeIn 0.3s ease" }}>
                  <div>
                    <div style={{ fontSize:14,fontWeight:600,color:"#F1F5F9" }}>Confirm: {pendingDec==="approve"?"Approve":pendingDec==="reject"?"Reject":"Send for Manual Review"} Claim #{scoreData.claim_id}?</div>
                    <div style={{ fontSize:12,color:"#6B7280",marginTop:3 }}>This will be logged. Dashboard counts will update on next refresh.</div>
                  </div>
                  <div style={{ display:"flex",gap:10 }}>
                    <button onClick={()=>{setShowConfirm(false);setPendingDec(null);}} style={{ padding:"8px 18px",background:"transparent",border:"1px solid rgba(139,92,246,0.3)",borderRadius:8,color:"#6B7280",cursor:"pointer",fontSize:13 }}>Cancel</button>
                    <button onClick={handleConfirmDecision} disabled={submitting} style={{ padding:"8px 22px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:600,fontSize:13,cursor:submitting?"not-allowed":"pointer",boxShadow:"0 0 14px rgba(124,58,237,0.4)",opacity:submitting?0.7:1 }}>{submitting?"Saving…":"Confirm & Submit"}</button>
                  </div>
                </div>
              )}
            </>
          )}
          {submitted&&<div style={{ marginTop:20,background:"rgba(52,211,153,0.1)",border:"1px solid rgba(52,211,153,0.3)",borderRadius:10,padding:"14px 20px",textAlign:"center",color:"#34D399",fontWeight:600,fontSize:14,animation:"fadeIn 0.3s ease" }}>✓ Decision saved — redirecting to dashboard…</div>}
        </div>
      </div>

      {/* Bottom Bar */}
      <div style={{ position:"sticky",bottom:0,background:"#0F0F1A",borderTop:"1px solid rgba(139,92,246,0.2)",padding:"16px 32px",display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:50,flexShrink:0 }}>
        <div style={{ display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:8,height:8,borderRadius:"50%",background:RISK_COLOR,boxShadow:`0 0 8px ${RISK_COLOR}80` }}/>
          <span style={{ fontSize:13,color:"#6B7280" }}>Fraud Score: <span style={{ color:RISK_COLOR,fontWeight:700 }}>{FRAUD_SCORE}/100</span> — {RISK_LABEL} · Verification complete</span>
        </div>
        <div style={{ display:"flex",gap:12 }}>
          <button onClick={()=>navigate("/dashboard")} style={{ padding:"10px 24px",background:"transparent",border:"1px solid rgba(139,92,246,0.3)",color:"#6B7280",borderRadius:8,cursor:"pointer",fontSize:14,fontWeight:500 }}>← Back to Dashboard</button>
          <button onClick={handleDownloadPDF} style={{ padding:"10px 24px",background:"linear-gradient(135deg,#7C3AED,#4F46E5)",border:"none",borderRadius:8,color:"#fff",fontWeight:600,fontSize:14,cursor:"pointer",boxShadow:"0 0 20px rgba(124,58,237,0.4)" }}>⬇ Download PDF</button>
        </div>
      </div>

      <style>{`
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
}