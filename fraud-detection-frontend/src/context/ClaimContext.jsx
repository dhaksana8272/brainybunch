import { createContext, useContext, useState } from 'react'

const ClaimContext = createContext()

export function ClaimProvider({ children }) {
  const [claimData, setClaimData] = useState({
    claim_id:       null,
    filename:       null,
    extracted:      null,   // OCR extracted fields from backend
    email_status:   null,

    // GST Layer
    gst_result:     null,   // "Valid" | "Invalid"
    gst_number:     null,
    gst_score:      null,
    gst_explanation: null,

    // Cost Layer
    cost_result:    null,   // "Low" | "Medium" | "High" | "Critical"
    cost_analysis:  null,   // full result object from /cost/analyze

    // Accumulated fraud score (mirrors DB)
    fraud_score:    0,
    risk_level:     "Low",
  })

  const updateClaim = (key, value) =>
    setClaimData(prev => ({ ...prev, [key]: value }))

  const updateMany = (obj) =>
    setClaimData(prev => ({ ...prev, ...obj }))

  return (
    <ClaimContext.Provider value={{ claimData, updateClaim, updateMany }}>
      {children}
    </ClaimContext.Provider>
  )
}

export const useClaim = () => useContext(ClaimContext)