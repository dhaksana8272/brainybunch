import { useEffect, useRef, useCallback } from "react";
import { useClaim } from "../context/ClaimContext";
import { getToken } from "../services/api";

const BASE_URL     = "http://localhost:8000";
const POLL_MS      = 15_000;   // poll every 15 seconds

// ── Tiny imperative toast renderer ───────────────────────────────────────────
// No library needed — injects a styled div into the DOM and removes it after
// the animation finishes.

function showToast({ type = "success", title, message }) {
  const existing = document.getElementById("fs-email-toast");
  if (existing) existing.remove();

  const bg      = type === "success" ? "#064e3b" : "#7f1d1d";
  const border  = type === "success" ? "#34d399" : "#ef4444";
  const icon    = type === "success" ? "✅" : "❌";

  const el = document.createElement("div");
  el.id    = "fs-email-toast";
  el.style.cssText = `
    position: fixed;
    bottom: 80px;
    right: 24px;
    z-index: 99999;
    min-width: 300px;
    max-width: 380px;
    background: ${bg};
    border: 1.5px solid ${border};
    border-radius: 12px;
    padding: 16px 20px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    font-family: 'Inter', sans-serif;
    animation: fsToastIn 0.35s cubic-bezier(0.4,0,0.2,1) forwards;
    cursor: pointer;
  `;

  el.innerHTML = `
    <style>
      @keyframes fsToastIn  { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
      @keyframes fsToastOut { from { opacity:1; transform:translateY(0); }   to { opacity:0; transform:translateY(20px); } }
    </style>
    <div style="display:flex;align-items:flex-start;gap:12px;">
      <span style="font-size:20px;flex-shrink:0;">${icon}</span>
      <div>
        <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:4px;">${title}</div>
        <div style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.5;">${message}</div>
      </div>
      <span style="margin-left:auto;font-size:16px;color:rgba(255,255,255,0.4);flex-shrink:0;cursor:pointer;"
            onclick="document.getElementById('fs-email-toast')?.remove()">✕</span>
    </div>
  `;

  document.body.appendChild(el);
  el.addEventListener("click", () => el.remove());

  // Auto-dismiss after 6 s
  setTimeout(() => {
    if (document.getElementById("fs-email-toast")) {
      el.style.animation = "fsToastOut 0.3s ease forwards";
      setTimeout(() => el.remove(), 300);
    }
  }, 6_000);
}

// ── Hook ─────────────────────────────────────────────────────────────────────
export function useEmailToast() {
  const { claimData } = useClaim();
  const timerRef      = useRef(null);

  const poll = useCallback(async () => {
    const claim_id = claimData?.claim_id;
    const token    = getToken();
    if (!claim_id || !token) return;

    try {
      const res  = await fetch(`${BASE_URL}/email/toast/${claim_id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.has_toast) {
        showToast({ type: data.type, title: data.title, message: data.message });
      }
    } catch {
      // silently ignore network errors — this is a background poll
    }
  }, [claimData?.claim_id]);

  useEffect(() => {
    // Poll immediately on mount, then every POLL_MS
    poll();
    timerRef.current = setInterval(poll, POLL_MS);
    return () => clearInterval(timerRef.current);
  }, [poll]);
}