import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useClaim } from "../context/ClaimContext";
import { uploadFile, runOCR } from "../services/api";

const T = {
  bg: "#0A0A0F", surface: "#0F0F1A", card: "#13131F",
  cardBorder: "rgba(139,92,246,0.15)", purple: "#7C3AED",
  purpleL: "#8B5CF6", purpleGlow: "rgba(124,58,237,0.35)",
  text: "#FFFFFF", textMuted: "rgba(255,255,255,0.45)",
  textDim: "rgba(255,255,255,0.22)", green: "#10B981",
  red: "#EF4444", amber: "#F59E0B",
};

// ── 6-step flow matching OCREmail exactly ────────────────────────────────────
const STEPS = [
  { id: 1, label: "Document Upload",     path: "/claim/upload"            },
  { id: 2, label: "OCR & Email",         path: "/claim/ocr-email"         },
  { id: 3, label: "GST Validation",      path: "/claim/gst-validation"    },
  { id: 4, label: "Cost Intelligence",   path: "/claim/cost-intelligence" },
  { id: 5, label: "Tampering Detection", path: "/claim/tampering"         },
  { id: 6, label: "Fraud Score",         path: "/claim/fraud-score"       },
];

// ── Stepper styled exactly like OCREmail ─────────────────────────────────────
function ProgressStepper({ current }) {
  return (
    <div style={{
      padding: "18px 32px",
      background: T.surface,
      borderBottom: `1px solid rgba(139,92,246,0.1)`,
      flexShrink: 0,
      overflowX: "auto",
      scrollbarWidth: "none",
    }}>
      <div style={{ display: "flex", alignItems: "center", minWidth: 720, maxWidth: 1000, margin: "0 auto" }}>
        {STEPS.map((step, idx) => {
          const done    = step.id < current;
          const active  = step.id === current;
          return (
            <div key={step.id} style={{ display: "flex", alignItems: "center", flex: idx < STEPS.length - 1 ? 1 : "none" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: "50%",
                  background: done ? "#059669" : active ? "linear-gradient(135deg,#7C3AED,#4F46E5)" : "#1A1A2E",
                  border: active ? "2px solid #8B5CF6" : done ? "2px solid #059669" : "2px solid #2D2D4E",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 700,
                  color: done || active ? "#fff" : "#4B5563",
                  boxShadow: active ? "0 0 14px rgba(124,58,237,0.5)" : "none",
                }}>{done ? "✓" : step.id}</div>
                <span style={{
                  fontSize: 10, fontWeight: active ? 600 : 400,
                  color: active ? "#A78BFA" : done ? "#34D399" : "#4B5563",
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
  );
}

// ── Single document card (upload + OCR state) ─────────────────────────────────
function DocCard({ doc, index, onRemove, isOnly }) {
  const statusColor = doc.status === "done"
    ? T.green
    : doc.status === "processing" || doc.status === "uploading"
    ? T.purpleL
    : doc.status === "error"
    ? T.red
    : T.textDim;

  const statusLabel = {
    idle:       "Waiting",
    uploading:  "Uploading…",
    processing: "Running OCR…",
    done:       "Complete",
    error:      "Failed",
  }[doc.status] || "Waiting";

  return (
    <div style={{
      background: T.card,
      border: `1px solid ${doc.status === "done" ? "rgba(16,185,129,0.3)" : doc.status === "error" ? "rgba(239,68,68,0.3)" : T.cardBorder}`,
      borderRadius: 12, padding: "14px 16px",
      display: "flex", flexDirection: "column", gap: 10,
      transition: "all 0.2s",
    }}>
      {/* File info row */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8, flexShrink: 0,
          background: doc.status === "done" ? "rgba(16,185,129,0.1)" : "rgba(139,92,246,0.1)",
          border: `1px solid ${doc.status === "done" ? "rgba(16,185,129,0.25)" : "rgba(139,92,246,0.2)"}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "1rem",
        }}>
          {doc.file.name.endsWith(".pdf") ? "📑" : "🖼️"}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: "0.84rem", fontWeight: 700, color: T.text,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>{doc.file.name}</div>
          <div style={{ fontSize: "0.71rem", color: T.textDim }}>
            {(doc.file.size / 1024).toFixed(1)} KB
            {doc.claimId && <span style={{ color: T.purpleL, marginLeft: 6 }}>· Claim #{doc.claimId}</span>}
          </div>
        </div>
        {/* Status badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          {(doc.status === "uploading" || doc.status === "processing") && (
            <span style={{
              width: 14, height: 14, border: "2px solid rgba(139,92,246,0.3)",
              borderTopColor: T.purpleL, borderRadius: "50%",
              display: "inline-block", animation: "spin 0.7s linear infinite",
            }} />
          )}
          <span style={{
            fontSize: "0.71rem", fontWeight: 700, color: statusColor,
            background: `${statusColor}18`,
            border: `1px solid ${statusColor}30`,
            borderRadius: 20, padding: "2px 9px",
          }}>{statusLabel}</span>
          {/* Remove button — always show unless it's the only card and it's idle */}
          {!(isOnly && doc.status === "idle") && (
            <button onClick={() => onRemove(index)} style={{
              width: 24, height: 24, borderRadius: 6,
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
              color: T.red, fontSize: "0.8rem", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.13s",
            }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.18)"}
              onMouseLeave={e => e.currentTarget.style.background = "rgba(239,68,68,0.08)"}
            >✕</button>
          )}
        </div>
      </div>

      {/* Error message */}
      {doc.status === "error" && doc.error && (
        <div style={{ fontSize: "0.75rem", color: T.red, background: "rgba(239,68,68,0.06)", borderRadius: 7, padding: "7px 10px" }}>
          ⚠️ {doc.error}
        </div>
      )}

      {/* Extracted fields — shown after OCR completes */}
      {doc.status === "done" && doc.extracted && (
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 7,
          borderTop: `1px solid ${T.cardBorder}`, paddingTop: 10,
        }}>
          {[
            { label: "Hospital / Pharmacy", value: doc.extracted.hospital_name },
            { label: "Patient / Customer",  value: doc.extracted.patient_name  },
            { label: "Bill Number",         value: doc.extracted.bill_number   },
            { label: "GST Number",          value: doc.extracted.gst_number    },
            { label: "Date",                value: doc.extracted.date          },
            { label: "Amount",              value: doc.extracted.amount ? `₹${doc.extracted.amount}` : null },
          ].map((field, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.02)", border: `1px solid ${T.cardBorder}`,
              borderRadius: 8, padding: "9px 12px",
            }}>
              <div style={{ fontSize: "0.62rem", fontWeight: 700, color: T.textDim, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>
                {field.label}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: field.value ? T.text : T.textDim }}>
                  {field.value || "Not found"}
                </span>
                <span style={{
                  fontSize: "0.6rem", fontWeight: 700,
                  color: field.value ? T.green : T.red,
                  background: field.value ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                  border: `1px solid ${field.value ? "rgba(16,185,129,0.25)" : "rgba(239,68,68,0.25)"}`,
                  borderRadius: 20, padding: "1px 6px", flexShrink: 0,
                }}>{field.value ? "✓" : "✗"}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function DocumentUpload() {
  const navigate          = useNavigate();
  const dropZoneRef       = useRef(null);
  const hiddenInputRef    = useRef(null);
  const { updateMany }    = useClaim();

  // Each doc: { file, status, claimId, extracted, error }
  const [docs,    setDocs]    = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [mounted,  setMounted]  = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  // ── Add files (dedup by name) ──────────────────────────────────────────────
  const addFiles = (files) => {
    const incoming = Array.from(files).filter(f =>
      /\.(pdf|jpg|jpeg|png)$/i.test(f.name)
    );
    if (!incoming.length) return;
    setDocs(prev => {
      const existingNames = new Set(prev.map(d => d.file.name));
      const fresh = incoming
        .filter(f => !existingNames.has(f.name))
        .map(f => ({ file: f, status: "idle", claimId: null, extracted: null, error: null }));
      return [...prev, ...fresh];
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  const handleFileInput = (e) => {
    addFiles(e.target.files);
    // Reset so the same file can be re-added after removal
    e.target.value = "";
  };

  const removeDoc = (idx) => {
    setDocs(prev => prev.filter((_, i) => i !== idx));
  };

  // ── Process a single document (upload → OCR) ──────────────────────────────
  const processDoc = async (idx) => {
    const doc = docs[idx];
    if (!doc || doc.status !== "idle") return;

    // Upload
    setDocs(prev => prev.map((d, i) => i === idx ? { ...d, status: "uploading", error: null } : d));
    const upRes = await uploadFile(doc.file);
    if (!upRes.success) {
      setDocs(prev => prev.map((d, i) => i === idx ? { ...d, status: "error", error: upRes.error } : d));
      return;
    }
    const id = upRes.claim_id;
    setDocs(prev => prev.map((d, i) => i === idx ? { ...d, claimId: id, status: "processing" } : d));

    // OCR
    const ocrRes = await runOCR(id);
    if (!ocrRes.success) {
      setDocs(prev => prev.map((d, i) => i === idx ? { ...d, status: "error", error: ocrRes.error } : d));
      return;
    }

    setDocs(prev => prev.map((d, i) =>
      i === idx ? { ...d, status: "done", extracted: ocrRes.extracted } : d
    ));

    // Push first successful doc into global context
    updateMany({
      claim_id:  id,
      filename:  doc.file.name,
      extracted: ocrRes.extracted,
      raw_text:  ocrRes.raw_text,
      entities:  ocrRes.entities,
    });
  };

  // Process all idle docs
  const processAll = async () => {
    const idleIndices = docs.map((d, i) => d.status === "idle" ? i : -1).filter(i => i >= 0);
    await Promise.all(idleIndices.map(i => processDoc(i)));
  };

  const anyIdle       = docs.some(d => d.status === "idle");
  const anyProcessing = docs.some(d => d.status === "uploading" || d.status === "processing");
  const allDone       = docs.length > 0 && docs.every(d => d.status === "done");
  const doneCount     = docs.filter(d => d.status === "done").length;

  const handleNext = async () => {
    if (anyIdle) await processAll();
    navigate("/claim/ocr-email");
  };

  return (
    <div style={{
      minHeight: "100vh", background: T.bg,
      fontFamily: "'DM Sans', sans-serif",
      display: "flex", flexDirection: "column", overflowY: "auto",
    }}>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeIn  { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes popIn   { from { opacity:0; transform:scale(0.92); } to { opacity:1; transform:scale(1); } }
      `}</style>

      {/* ── Top Nav ──────────────────────────────────────────────────────── */}
      <header style={{
        height: "60px", background: T.surface,
        borderBottom: `1px solid ${T.cardBorder}`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 32px", flexShrink: 0,
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <button onClick={() => navigate("/dashboard")} style={{
          background: "transparent", border: `1px solid rgba(139,92,246,0.3)`,
          color: "#A78BFA", padding: "8px 16px", borderRadius: 8,
          cursor: "pointer", fontSize: 13, fontWeight: 500,
        }}>← Dashboard</button>
        
        <span style={{ fontWeight: 800, fontSize: "0.95rem", color: T.text }}>
          
          Claim<span style={{ color: T.purpleL }}>GuardAI</span>
          {/* <span style={{ color: T.amber, fontSize: "0.45rem", marginLeft: "2px", verticalAlign: "super" }}>AI</span> */}
        </span>
        <span style={{ fontSize: 13, color: "#6B7280" }}>Claim Verification Flow</span>
      </header>

      {/* ── Stepper (matches OCREmail exactly) ───────────────────────────── */}
      <ProgressStepper current={1} />

      {/* ── Main Content ─────────────────────────────────────────────────── */}
      <div style={{
        flex: 1, padding: "28px 32px 120px",
        maxWidth: 1300, width: "100%", margin: "0 auto", boxSizing: "border-box",
        opacity: mounted ? 1 : 0, transition: "all 0.45s ease",
        display: "flex", gap: 24,
      }}>

        {/* ── Left Panel: drop zone + doc list ─────────────────────────── */}
        <div style={{ flex: "0 0 420px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: T.text, margin: 0 }}>Document Upload</h2>
            <p style={{ fontSize: "0.73rem", color: T.textDim, margin: "4px 0 0" }}>
              Step 1 of 6 — Upload medical bills or discharge summaries
            </p>
          </div>

          {/* Drop zone — always visible for adding more docs */}
          <div
            onClick={() => hiddenInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? T.purpleL : docs.length > 0 ? "rgba(139,92,246,0.35)" : T.cardBorder}`,
              borderRadius: 16,
              background: dragOver ? "rgba(139,92,246,0.08)" : "rgba(255,255,255,0.01)",
              padding: docs.length > 0 ? "20px 24px" : "40px 24px",
              cursor: "pointer", textAlign: "center", transition: "all 0.2s",
            }}
          >
            <input
              ref={hiddenInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              multiple
              style={{ display: "none" }}
              onChange={handleFileInput}
            />
            {docs.length > 0 ? (
              /* Compact add-more state */
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: "50%",
                  background: "rgba(139,92,246,0.12)", border: `1.5px solid rgba(139,92,246,0.3)`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.1rem", color: T.purpleL, fontWeight: 800,
                }}>+</div>
                <div style={{ textAlign: "left" }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, color: T.purpleL }}>Add more documents</div>
                  <div style={{ fontSize: "0.71rem", color: T.textDim }}>PDF, JPG, PNG · Max 10MB each</div>
                </div>
              </div>
            ) : (
              /* Initial empty state */
              <>
                <div style={{ fontSize: "2.8rem", marginBottom: 12, opacity: 0.5 }}>☁️</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 700, color: T.textMuted, marginBottom: 6 }}>
                  Drag & drop your documents
                </div>
                <div style={{ fontSize: "0.75rem", color: T.textDim }}>PDF, JPG, or PNG · Max 10MB each · Multiple files supported</div>
              </>
            )}
          </div>

          {/* Upload all button — shown when there are idle docs */}
          {anyIdle && !anyProcessing && (
            <button
              onClick={processAll}
              style={{
                width: "100%", padding: "12px",
                background: "linear-gradient(135deg,#7C3AED,#4F46E5)",
                border: "none", borderRadius: 11, color: "#fff",
                fontSize: "0.9rem", fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                boxShadow: `0 4px 18px ${T.purpleGlow}`,
              }}
            >
              🔍 Upload & Extract {docs.filter(d => d.status === "idle").length > 1
                ? `All ${docs.filter(d => d.status === "idle").length} Documents`
                : "Document"}
            </button>
          )}

          {/* Processing indicator */}
          {anyProcessing && (
            <div style={{
              display: "flex", alignItems: "center", gap: 10,
              background: "rgba(139,92,246,0.07)", border: `1px solid rgba(139,92,246,0.2)`,
              borderRadius: 10, padding: "12px 16px",
              fontSize: "0.84rem", color: T.purpleL, fontWeight: 600,
            }}>
              <span style={{
                width: 16, height: 16,
                border: "2.5px solid rgba(139,92,246,0.3)", borderTopColor: T.purpleL,
                borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite",
              }} />
              Processing documents…
            </div>
          )}

          {/* All done summary */}
          {allDone && (
            <div style={{
              background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.3)",
              borderRadius: 11, padding: "13px 16px",
              fontSize: "0.85rem", color: T.green, fontWeight: 600,
            }}>
              ✓ {doneCount} document{doneCount > 1 ? "s" : ""} processed & stored — ready to proceed
            </div>
          )}
        </div>

        {/* ── Right Panel: document cards ───────────────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>

          {docs.length === 0 ? (
            /* Empty state placeholder */
            <div style={{
              flex: 1, display: "flex", flexDirection: "column",
              alignItems: "center", justifyContent: "center",
              background: T.card, border: `1px solid ${T.cardBorder}`,
              borderRadius: 16, padding: "60px 40px", textAlign: "center",
            }}>
              <div style={{ fontSize: "4rem", marginBottom: 16, opacity: 0.2 }}>📋</div>
              <div style={{ fontSize: "1rem", fontWeight: 700, color: T.textMuted, marginBottom: 8 }}>
                No documents uploaded yet
              </div>
              <div style={{ fontSize: "0.8rem", color: T.textDim, maxWidth: "280px", lineHeight: 1.6 }}>
                Upload one or more medical documents to extract and verify their details automatically.
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontSize: "0.9rem", fontWeight: 700, color: T.text }}>
                  Documents
                  <span style={{
                    marginLeft: 8, fontSize: "0.72rem", fontWeight: 700,
                    color: T.purpleL, background: "rgba(139,92,246,0.12)",
                    border: `1px solid rgba(139,92,246,0.25)`, borderRadius: 20, padding: "2px 9px",
                  }}>{docs.length}</span>
                </div>
                {doneCount > 0 && (
                  <span style={{ fontSize: "0.75rem", color: T.green, fontWeight: 600 }}>
                    ✓ {doneCount}/{docs.length} extracted
                  </span>
                )}
              </div>

              {/* Doc cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {docs.map((doc, idx) => (
                  <div key={`${doc.file.name}-${idx}`} style={{ animation: "popIn 0.25s ease" }}>
                    <DocCard
                      doc={doc}
                      index={idx}
                      onRemove={removeDoc}
                      isOnly={docs.length === 1}
                    />

                    {/* Per-doc process button — shown when this specific doc is idle and others are done */}
                    {doc.status === "idle" && doneCount > 0 && !anyProcessing && (
                      <button
                        onClick={() => processDoc(idx)}
                        style={{
                          marginTop: 6, width: "100%", padding: "8px",
                          background: "rgba(139,92,246,0.08)", border: `1px solid rgba(139,92,246,0.25)`,
                          borderRadius: 8, color: T.purpleL, fontSize: "0.78rem", fontWeight: 700,
                          cursor: "pointer", transition: "all 0.13s",
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(139,92,246,0.16)"}
                        onMouseLeave={e => e.currentTarget.style.background = "rgba(139,92,246,0.08)"}
                      >
                        🔍 Extract This Document
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add more — inline button below cards */}
              <button
                onClick={() => hiddenInputRef.current?.click()}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  padding: "11px", borderRadius: 10,
                  background: "transparent", border: `2px dashed rgba(139,92,246,0.25)`,
                  color: T.textDim, fontSize: "0.82rem", fontWeight: 600,
                  cursor: "pointer", transition: "all 0.15s",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = "rgba(139,92,246,0.5)";
                  e.currentTarget.style.color = T.purpleL;
                  e.currentTarget.style.background = "rgba(139,92,246,0.05)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = "rgba(139,92,246,0.25)";
                  e.currentTarget.style.color = T.textDim;
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <span style={{
                  width: 22, height: 22, borderRadius: "50%",
                  background: "rgba(139,92,246,0.12)", border: `1px solid rgba(139,92,246,0.3)`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "0.9rem", color: T.purpleL,
                }}>+</span>
                Add another document
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Bottom Bar ───────────────────────────────────────────────────── */}
      <div style={{
        position: "sticky", bottom: 0,
        background: `${T.surface}EE`, backdropFilter: "blur(12px)",
        borderTop: `1px solid ${T.cardBorder}`,
        padding: "14px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        zIndex: 50, flexShrink: 0,
      }}>
        <span style={{ fontSize: "0.78rem", color: T.textDim }}>
          {allDone
            ? <span style={{ color: T.green }}>✓ {doneCount} document{doneCount > 1 ? "s" : ""} processed — ready to proceed</span>
            : anyProcessing
            ? <span style={{ color: T.purpleL }}>Processing documents…</span>
            : docs.length > 0
            ? `${docs.length} document${docs.length > 1 ? "s" : ""} queued — click Upload to extract`
            : "Upload documents or skip this step"}
        </span>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => navigate("/claim/ocr-email")} style={{
            padding: "10px 24px", borderRadius: 9,
            background: "transparent", border: `1px solid rgba(139,92,246,0.3)`,
            color: "#6B7280", fontSize: "0.87rem", fontWeight: 600, cursor: "pointer",
          }}>Skip →</button>
          <button
            onClick={handleNext}
            disabled={anyProcessing}
            style={{
              padding: "10px 28px", borderRadius: 9,
              background: anyProcessing ? "rgba(124,58,237,0.4)" : "linear-gradient(135deg,#7C3AED,#4F46E5)",
              border: "none", color: "#fff", fontSize: "0.87rem", fontWeight: 700,
              cursor: anyProcessing ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", gap: 8,
            }}
          >
            {anyProcessing ? (
              <><span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} /> Processing…</>
            ) : "Next → OCR & Email"}
          </button>
        </div>
      </div>
    </div>
  );
}