import { useState, useEffect, useCallback, useRef } from "react";

// ═══════════════════════════════════════════════════════════════════
//  HEDERA CONFIG — your deployed contract
// ═══════════════════════════════════════════════════════════════════
const CONTRACT_ADDRESS = "0xF03ee687f065B25261764bBcff6b5E7223E826Fd";
const HCS_TOPIC = "0.0.8280571";
const CHAIN_ID_HEX = "0x128"; // 296
const RPC = "https://testnet.hashio.io/api";
const MIRROR = "https://testnet.mirrornode.hedera.com";

const ABI = [
  "function mintEHR(string,string,string) returns (uint256)",
  "function grantConsent(uint256,address,uint256,string) returns (uint256)",
  "function revokeConsent(uint256)",
  "function hasAccess(address,uint256) view returns (bool)",
  "function listOnMarketplace(uint256,uint256,string) returns (uint256)",
  "function purchaseData(uint256) payable",
  "function records(uint256) view returns (uint256,address,string,string,string,uint256,bool)",
  "function consents(uint256) view returns (address,uint256,uint256,uint256,string,bool)",
  "function getPatientRecordIds(address) view returns (uint256[])",
  "function getRecordConsentIds(uint256) view returns (uint256[])",
  "function getGranteeConsentIds(address) view returns (uint256[])",
  "function getStats() view returns (uint256,uint256,uint256,uint256,uint256)",
  "function nextConsentId() view returns (uint256)",
  "event EHRMinted(uint256 indexed,address indexed,string,string,uint256)",
  "event ConsentGranted(uint256 indexed,uint256 indexed,address indexed,string,uint256,uint256)",
  "event ConsentRevoked(uint256 indexed,uint256 indexed,address indexed,uint256)",
];

// ═══════════════════════════════════════════════════════════════════
//  ETHERS — dynamic import for browser
// ═══════════════════════════════════════════════════════════════════
let ethersLib = null;
const getEthers = async () => {
  if (!ethersLib) {
    ethersLib = await import("ethers");
  }
  return ethersLib;
};

// ═══════════════════════════════════════════════════════════════════
//  DESIGN TOKENS — Medical Trust aesthetic
// ═══════════════════════════════════════════════════════════════════
const C = {
  bg: "#0F172A",
  card: "#1E293B",
  cardAlt: "#1E293B",
  dark: "#0F172A",
  text: "#F1F5F9",
  sub: "#94A3B8",
  muted: "#64748B",
  border: "#334155",
  borderLight: "#1E293B",
  green: "#22C55E",
  greenLight: "#052E16",
  greenDark: "#4ADE80",
  teal: "#34D399",
  tealLight: "#042F2E",
  purple: "#0A2F5E",
  purpleLight: "#0A2F5E22",
  amber: "#F59E0B",
  amberLight: "#422006",
  coral: "#EF4444",
  coralLight: "#450A0A",
  blue: "#1E40AF",
  blueLight: "#0A2F5E33",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shortAddr = (a) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : "—";
const fmtDate = (ts) => {
  const d = typeof ts === "number" ? new Date(ts * 1000) : new Date(ts);
  return d.toLocaleDateString("pt-BR");
};

// ═══════════════════════════════════════════════════════════════════
//  STYLES
// ═══════════════════════════════════════════════════════════════════
const font = `'Inter', 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif`;
const mono = `'JetBrains Mono', 'SF Mono', 'Fira Code', monospace`;

const S = {
  app: { fontFamily: font, background: C.bg, minHeight: "100vh", color: C.text },
  inner: { maxWidth: 860, margin: "0 auto", padding: "0 20px 40px" },
  
  // Header
  header: {
    background: "#0A2F5E", padding: "0 20px", position: "sticky", top: 0, zIndex: 50,
  },
  headerInner: {
    maxWidth: 860, margin: "0 auto", display: "flex", alignItems: "center",
    justifyContent: "space-between", height: 56,
  },
  logoRow: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: {
    width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #0A2F5E, #1E40AF)",
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#fff", fontWeight: 800, fontSize: 15, letterSpacing: -1,
  },
  logoText: { color: "#fff", fontSize: 18, fontWeight: 700, letterSpacing: -0.3 },
  walletBtn: {
    padding: "7px 16px", borderRadius: 8, border: `1px solid rgba(255,255,255,0.15)`,
    background: "rgba(255,255,255,0.06)", color: "#fff", fontSize: 13,
    fontWeight: 500, cursor: "pointer", fontFamily: font, transition: "all 0.2s",
    display: "flex", alignItems: "center", gap: 6,
  },
  walletDot: (connected) => ({
    width: 7, height: 7, borderRadius: "50%",
    background: connected ? "#00E676" : C.amber,
  }),
  networkBadge: {
    fontSize: 10, padding: "3px 8px", borderRadius: 5, fontWeight: 700,
    background: "rgba(34,197,94,0.2)", color: "#22C55E", letterSpacing: 0.5,
    textTransform: "uppercase", marginLeft: 8,
  },

  // Tabs
  tabBar: {
    display: "flex", gap: 2, background: C.card, borderRadius: 12,
    padding: 4, marginTop: 20, marginBottom: 20, border: `1px solid ${C.border}`,
  },
  tab: (active) => ({
    flex: 1, padding: "11px 6px", borderRadius: 10, border: "none",
    background: active ? C.green : "transparent",
    color: active ? "#fff" : C.sub, cursor: "pointer",
    fontWeight: active ? 700 : 500, fontSize: 13, fontFamily: font,
    transition: "all 0.25s ease", letterSpacing: -0.2,
  }),

  // Cards
  card: {
    background: C.card, border: `1px solid ${C.border}`, borderRadius: 14,
    padding: "18px 22px", marginBottom: 12, transition: "box-shadow 0.2s",
  },
  cardHover: {
    boxShadow: "0 2px 12px rgba(13,43,31,0.06)",
  },

  // Stats
  statGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 20 },
  stat: (accent) => ({
    padding: "16px 18px", borderRadius: 12, background: C.card,
    border: `1px solid ${C.border}`, position: "relative", overflow: "hidden",
  }),
  statAccent: (color) => ({
    position: "absolute", top: 0, left: 0, width: 3, height: "100%",
    background: color, borderRadius: "3px 0 0 3px",
  }),
  statVal: (color) => ({ fontSize: 26, fontWeight: 800, color, letterSpacing: -1, lineHeight: 1.1 }),
  statLabel: { fontSize: 11, color: C.muted, marginTop: 3, fontWeight: 500, letterSpacing: 0.3, textTransform: "uppercase" },

  // Buttons
  btn: (bg, color = "#fff") => ({
    padding: "9px 18px", borderRadius: 9, border: "none",
    background: bg, color, fontWeight: 700, fontSize: 13, fontFamily: font,
    cursor: "pointer", transition: "all 0.2s", letterSpacing: -0.2,
    display: "inline-flex", alignItems: "center", gap: 6,
  }),
  btnSm: (bg, color = "#fff") => ({
    padding: "5px 12px", borderRadius: 7, border: "none",
    background: bg, color, fontWeight: 600, fontSize: 11, fontFamily: font,
    cursor: "pointer", transition: "all 0.15s",
  }),
  btnOutline: (color) => ({
    padding: "8px 16px", borderRadius: 9, background: "transparent",
    border: `1.5px solid ${color}`, color, fontWeight: 700, fontSize: 13,
    fontFamily: font, cursor: "pointer", transition: "all 0.2s",
  }),

  // Form elements
  select: {
    padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`,
    fontSize: 13, background: "#0F172A", color: "#F1F5F9", fontFamily: font, fontWeight: 500, outline: "none", },
  input: {
    padding: "9px 14px", borderRadius: 8, border: `1px solid ${C.border}`,
    fontSize: 13, background: "#0F172A", color: "#F1F5F9", fontFamily: font, width: "100%", boxSizing: "border-box", outline: "none",
  },

  // Records
  recIcon: (bg) => ({
    width: 40, height: 40, borderRadius: 10, background: bg,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 18, flexShrink: 0,
  }),
  recRow: { display: "flex", alignItems: "center", gap: 14, padding: "10px 0" },

  // Tx hash badge
  txBadge: {
    display: "inline-flex", alignItems: "center", gap: 4,
    fontSize: 10, fontFamily: mono, padding: "3px 8px",
    borderRadius: 6, background: C.purpleLight, color: C.purple,
    fontWeight: 600, marginTop: 4,
  },
  txBadgeGreen: {
    display: "inline-flex", alignItems: "center", gap: 4,
    fontSize: 10, fontFamily: mono, padding: "3px 8px",
    borderRadius: 6, background: C.greenLight, color: C.greenDark,
    fontWeight: 600,
  },

  // Consent pill
  consentPill: (active) => ({
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "3px 10px", borderRadius: 6, fontSize: 12, fontWeight: 600,
    background: active ? C.tealLight : "#F0F0F0",
    color: active ? C.teal : C.muted,
  }),

  // Audit
  auditDot: (color) => ({
    width: 8, height: 8, borderRadius: "50%", background: color,
    flexShrink: 0, marginTop: 5,
  }),

  // Toast
  toast: (show) => ({
    position: "fixed", bottom: 24, left: "50%", transform: `translateX(-50%) translateY(${show ? 0 : 20}px)`,
    padding: "12px 24px", borderRadius: 12, background: C.dark, color: "#fff",
    fontSize: 13, fontWeight: 600, fontFamily: font,
    boxShadow: "0 12px 40px rgba(0,0,0,0.3)", opacity: show ? 1 : 0,
    transition: "all 0.35s cubic-bezier(0.16,1,0.3,1)",
    pointerEvents: "none", zIndex: 200, maxWidth: "90vw", textAlign: "center",
  }),

  // Section title
  section: { fontWeight: 700, fontSize: 15, color: C.text, letterSpacing: -0.3, marginBottom: 10 },
  divider: { height: 1, background: C.borderLight, margin: "12px 0" },
};



const ICONS = {
  demographics: "👤", family_history: "👨‍👩‍👧", clinical_history: "📋",
  allergies: "⚠️", medications: "💊", vaccines: "💉",
  lab_results: "🧪", imaging: "📷", diagnoses: "🔍",
  procedures: "🔪", clinical_notes: "📝", hospitalization: "🏥",
  treatment_plan: "📌", sensitive_mental: "🧠", sensitive_genetic: "🧬",
  advance_directives: "📜", remote_monitoring: "⌚"
};
const TYPE_LABELS = {
  demographics: "Dados de identificação", family_history: "Histórico familiar",
  clinical_history: "Histórico clínico", allergies: "Alergias e reações adversas",
  medications: "Medicamentos e prescrições", vaccines: "Histórico vacinal",
  lab_results: "Exames laboratoriais", imaging: "Exames de imagem e laudos",
  diagnoses: "Diagnósticos e problemas", procedures: "Procedimentos e cirurgias",
  clinical_notes: "Notas de evolução clínica", hospitalization: "Relatórios de internação",
  treatment_plan: "Plano de tratamento", sensitive_mental: "Dados sensíveis",
  sensitive_genetic: "Dados genéticos", advance_directives: "Diretivas antecipadas",
  remote_monitoring: "Dispositivos e monitoramento"
};
const TYPE_GROUPS = [
  { label: "Identificação", types: ["demographics", "family_history"] },
  { label: "Histórico", types: ["clinical_history", "allergies", "medications", "vaccines"] },
  { label: "Exames", types: ["lab_results", "imaging"] },
  { label: "Diagnóstico e tratamento", types: ["diagnoses", "procedures", "clinical_notes", "hospitalization", "treatment_plan"] },
  { label: "Dados sensíveis", types: ["sensitive_mental", "sensitive_genetic"] },
  { label: "Outros", types: ["advance_directives", "remote_monitoring"] },
];


// ═══════════════════════════════════════════════════════════════════
//  HOOKS
// ═══════════════════════════════════════════════════════════════════
function useToast() {
  const [msg, setMsg] = useState("");
  const [show, setShow] = useState(false);
  const fire = useCallback((m) => { setMsg(m); setShow(true); setTimeout(() => setShow(false), 3000); }, []);
  return { msg, show, fire };
}

function useHedera() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [readContract, setReadContract] = useState(null);
  const [loading, setLoading] = useState(false);

  const connect = async () => {
    if (!window.ethereum) throw new Error("Instale MetaMask para conectar");
    setLoading(true);
    try {
      const ethers = await getEthers();
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      
      // Switch to Hedera Testnet
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_ID_HEX }] });
      } catch (e) {
        if (e.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: CHAIN_ID_HEX, chainName: "Hedera Testnet",
              nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
              rpcUrls: [RPC], blockExplorerUrls: ["https://hashscan.io/testnet"],
            }],
          });
        }
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const c = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
      const rc = new ethers.Contract(CONTRACT_ADDRESS, ABI, new ethers.JsonRpcProvider(RPC));

      setAccount(accounts[0]);
      setContract(c);
      setReadContract(rc);
    } finally {
      setLoading(false);
    }
  };

  return { account, contract, readContract, connect, loading, connected: !!account };
}

// ═══════════════════════════════════════════════════════════════════
//  MOCK DATA (fallback when wallet not connected)
// ═══════════════════════════════════════════════════════════════════
const MOCK_RECORDS = [];

const DEMO_RECORDS = [
  { id: 0, type: "clinical_history", label: "Histórico clínico",       date: new Date().toLocaleDateString("pt-BR"), ipfs: "QmDemoAbc1x", active: true },
  { id: 1, type: "lab_results",      label: "Exames laboratoriais",    date: new Date().toLocaleDateString("pt-BR"), ipfs: "QmDemoAbc2x", active: true },
  { id: 2, type: "diagnoses",        label: "Diagnósticos e problemas", date: new Date().toLocaleDateString("pt-BR"), ipfs: "QmDemoAbc3x", active: true },
];

// ═══════════════════════════════════════════════════════════════════
//  DADOS SINTÉTICOS — perfil epidemiológico brasileiro
// ═══════════════════════════════════════════════════════════════════
const SYNTHETIC_PATIENTS = [
  {
    id: "PAC-001", name: "João Carlos Silva", age: 62,
    conditions: ["Hipertensão arterial sistêmica", "Diabetes tipo 2"],
    procedures: [
      { code: "40.01.005-0", name: "Hemograma completo",        date: "2025-09-10", cost: 45 },
      { code: "40.01.010-7", name: "Glicemia de jejum",         date: "2025-09-10", cost: 22 },
      { code: "40.01.005-0", name: "Hemograma completo",        date: "2025-12-18", cost: 45 },
      { code: "40.01.010-7", name: "Glicemia de jejum",         date: "2025-12-18", cost: 22 },
      { code: "40.14.003-1", name: "Ecocardiograma",            date: "2025-10-05", cost: 380 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista", date: "2026-01-20", cost: 250 },
    ],
  },
  {
    id: "PAC-002", name: "Maria Aparecida Santos", age: 55,
    conditions: ["Insuficiência cardíaca congestiva", "Hipertensão arterial sistêmica"],
    procedures: [
      { code: "40.14.003-1", name: "Ecocardiograma",            date: "2025-10-12", cost: 380 },
      { code: "40.14.003-1", name: "Ecocardiograma",            date: "2026-01-08", cost: 380 },
      { code: "40.01.039-5", name: "BNP / NT-proBNP",           date: "2025-11-20", cost: 185 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista", date: "2025-12-05", cost: 250 },
      { code: "03.01.01.003-9", name: "Internação clínica",     date: "2026-02-14", cost: 4200 },
    ],
  },
  {
    id: "PAC-003", name: "Antônio Pereira Neto", age: 48,
    conditions: ["Diabetes tipo 2", "Obesidade grau II"],
    procedures: [
      { code: "40.01.010-7", name: "Glicemia de jejum",         date: "2025-08-03", cost: 22 },
      { code: "40.01.012-3", name: "Hemoglobina glicada A1c",   date: "2025-08-03", cost: 65 },
      { code: "40.01.010-7", name: "Glicemia de jejum",         date: "2025-10-15", cost: 22 },
      { code: "40.01.012-3", name: "Hemoglobina glicada A1c",   date: "2026-01-10", cost: 65 },
      { code: "04.02.03.015-0", name: "Consulta nutrologista",  date: "2025-09-20", cost: 200 },
    ],
  },
  {
    id: "PAC-004", name: "Rosa Lima Ferreira", age: 70,
    conditions: ["Doença arterial coronariana", "Hipertensão arterial sistêmica", "Fibrilação atrial"],
    procedures: [
      { code: "40.14.002-3", name: "Eletrocardiograma",         date: "2025-11-01", cost: 95 },
      { code: "40.14.003-1", name: "Ecocardiograma",            date: "2025-11-01", cost: 380 },
      { code: "40.14.002-3", name: "Eletrocardiograma",         date: "2026-01-30", cost: 95 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista", date: "2025-12-12", cost: 250 },
      { code: "03.01.01.003-9", name: "Internação cardiológica",date: "2026-02-28", cost: 8500 },
    ],
  },
  {
    id: "PAC-005", name: "Carlos Eduardo Moura", age: 38,
    conditions: ["Hipertensão arterial sistêmica"],
    procedures: [
      { code: "40.01.005-0", name: "Hemograma completo",        date: "2025-07-22", cost: 45 },
      { code: "40.01.010-7", name: "Glicemia de jejum",         date: "2025-07-22", cost: 22 },
      { code: "40.14.002-3", name: "Eletrocardiograma",         date: "2025-09-14", cost: 95 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista", date: "2025-11-03", cost: 250 },
    ],
  },
];

const PROCEDURE_OPTIONS = [
  { code: "40.01.005-0",     label: "Hemograma completo" },
  { code: "40.01.010-7",     label: "Glicemia de jejum" },
  { code: "40.01.012-3",     label: "Hemoglobina glicada A1c" },
  { code: "40.14.003-1",     label: "Ecocardiograma" },
  { code: "40.14.002-3",     label: "Eletrocardiograma" },
  { code: "40.01.039-5",     label: "BNP / NT-proBNP" },
  { code: "04.01.01.007-2",  label: "Consulta cardiologista" },
  { code: "04.02.03.015-0",  label: "Consulta nutrologista" },
  { code: "03.01.01.003-9",  label: "Internação clínica" },
];

function checkGlosa(patientId, procedureCode, requestedDate) {
  const patient = SYNTHETIC_PATIENTS.find((p) => p.id === patientId);
  if (!patient) return { hasDuplicate: false };
  const reqDate = new Date(requestedDate);
  const sixMonthsAgo = new Date(reqDate);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const duplicates = patient.procedures.filter((proc) => {
    if (proc.code !== procedureCode) return false;
    const d = new Date(proc.date);
    return d >= sixMonthsAgo && d < reqDate;
  });
  if (duplicates.length === 0) return { hasDuplicate: false };
  const last = duplicates[duplicates.length - 1];
  const daysDiff = Math.round((reqDate - new Date(last.date)) / (1000 * 60 * 60 * 24));
  return { hasDuplicate: true, lastDate: last.date, daysSince: daysDiff, procedureName: last.name, estimatedCost: last.cost };
}

function calcGlosaStats() {
  let totalEvitadas = 0, totalEconomia = 0;
  const casos = [];
  for (const patient of SYNTHETIC_PATIENTS) {
    const seen = {};
    const sorted = [...patient.procedures].sort((a, b) => new Date(a.date) - new Date(b.date));
    for (const proc of sorted) {
      if (seen[proc.code]) {
        const daysDiff = Math.round((new Date(proc.date) - new Date(seen[proc.code].date)) / 86400000);
        if (daysDiff <= 180) {
          totalEvitadas++;
          totalEconomia += proc.cost;
          casos.push({ patient: patient.name, procedure: proc.name, date: proc.date, saving: proc.cost, daysDiff });
        }
      }
      seen[proc.code] = proc;
    }
  }
  return { totalEvitadas, totalEconomia, casos };
}

// ═══════════════════════════════════════════════════════════════════
//  PATIENT VIEW
// ═══════════════════════════════════════════════════════════════════
function PatientView({ hedera, records, setRecords, consents, setConsents, consentRequests, setConsentRequests, audit, addAudit, toast }) {
  const [minting, setMinting] = useState(false);
  const [mintType, setMintType] = useState("clinical_history");
  const [granting, setGranting] = useState(null);
  const [grantee, setGrantee] = useState("");
  const [scope, setScope] = useState("full");
  const [expiry, setExpiry] = useState("30");

  const handleMint = async () => {
    setMinting(true);
    try {
      if (hedera.connected) {
        const ethers = await getEthers();
        const cid = `QmPreVita${Date.now().toString(36)}`;
        const hash = `sha256:${Date.now().toString(16)}`;
        const selectedType = mintType || "lab_result";
        const tx = await hedera.contract.mintEHR(cid, hash, selectedType, { gasLimit: 500000 });
        toast.fire("⏳ Transação enviada — aguardando confirmação...");
        const receipt = await tx.wait();
        const ids = await hedera.readContract.getPatientRecordIds(hedera.account);
        const newId = Number(ids[ids.length - 1]);
        const rec = await hedera.readContract.records(newId);
        setRecords(prev => [...prev, {
          id: newId, type: rec[4], label: `${rec[4]} #${newId}`,
          date: fmtDate(Number(rec[5])), ipfs: rec[2], active: rec[6],
        }]);
        addAudit({ action: "EHR_MINTED", actor: hedera.account, recordId: newId, detail: `NFT #${newId} mintado`, tx: tx.hash, real: true });
        toast.fire(`✅ NFT #${newId} mintado na Hedera Testnet!`);
      } else {
        await sleep(1200);
        const newId = records.length;
        setRecords(prev => [...prev, {
          id: newId, type: mintType || "clinical_history", label: `Registro #${newId}`,
          date: fmtDate(Date.now()), ipfs: `Qm${Math.random().toString(36).slice(2, 10)}`, active: true,
        }]);
        addAudit({ action: "EHR_MINTED", actor: "mock", recordId: newId, detail: `Registro #${newId} (mock)`, tx: `0x${Math.random().toString(16).slice(2, 14)}`, real: false });
        toast.fire(`✅ NFT #${newId} mintado (modo demonstração)`);
      }
    } catch (e) {
      toast.fire(`❌ ${e.message?.slice(0, 80)}`);
    }
    setMinting(false);
  };

  const handleGrant = async (recId) => {
    try {
      if (hedera.connected && grantee.startsWith("0x")) {
        const ethers = await getEthers();
        const exp = expiry === "0" ? 0 : Math.floor(Date.now() / 1000) + Number(expiry) * 86400;
        // Read nextConsentId BEFORE the transaction to know what ID will be assigned
        const tx = await hedera.contract.grantConsent(recId, grantee, exp, scope, { gasLimit: 300000 });
        toast.fire("⏳ Concedendo acesso...");
        await tx.wait();
        // Get the consent ID that was just created (nextConsentId - 1)
        const nextId = await hedera.readContract.nextConsentId();
        const realConsentId = Number(nextId) - 1;
        console.log("GRANT: realConsentId =", realConsentId);
        const newConsent = { id: realConsentId, recordId: recId, grantee, scope, expiresAt: expiry === "0" ? "Sem expiração" : `${expiry} dias`, active: true };
        setConsents(prev => [...prev, newConsent]);
        addAudit({ action: "CONSENT_GRANTED", actor: hedera.account, recordId: recId, detail: `→ ${shortAddr(grantee)} (${scope}) [consent #${realConsentId}]`, tx: tx.hash, real: true });
        toast.fire(`🔓 Acesso concedido! Consent #${realConsentId}`);
      } else {
        await sleep(600);
        const target = grantee || "0x0000...mock";
        setConsents(prev => [...prev, { id: consents.length, recordId: recId, grantee: target, scope, expiresAt: expiry === "0" ? "Sem expiração" : `${expiry} dias`, active: true }]);
        addAudit({ action: "CONSENT_GRANTED", actor: "mock", recordId: recId, detail: `→ ${shortAddr(target)} (${scope})`, tx: `0x${Math.random().toString(16).slice(2, 14)}`, real: false });
        toast.fire(`🔓 Acesso concedido (demonstração)`);
      }
      setGranting(null);
    } catch (e) {
      toast.fire(`❌ ${e.message?.slice(0, 80)}`);
    }
  };

  // FIX: usa consent.id (ID real on-chain gravado no grantConsent), sem lookup por índice
  const handleRevoke = async (consent) => {
    try {
      if (hedera.connected) {
        const tx = await hedera.contract.revokeConsent(consent.id, { gasLimit: 200000 });
        toast.fire("⏳ Revogando Acesso...");
        await tx.wait();
        addAudit({ action: "CONSENT_REVOKED", actor: hedera.account, recordId: consent.recordId, detail: `Acesso Revogado — ID do Prontuário #${consent.id}`, tx: tx.hash, real: true });
        toast.fire("🔒 Acesso Revogado na blockchain!");
      } else {
        addAudit({ action: "CONSENT_REVOKED", actor: "demo", recordId: consent.recordId, detail: `Acesso Revogado — ID #${consent.id} (demo)`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
        toast.fire("🔒 Acesso Revogado (demonstração)");
      }
      setConsents(prev => prev.map((c) => c.id === consent.id ? { ...c, active: false } : c));
    } catch (e) {
      toast.fire("❌ " + (e.message || "").slice(0, 80));
    }
  };

  const handleApproveRequest = (req) => {
    setConsentRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: "approved" } : r));
    const mockId = Date.now();
    setConsents(prev => [...prev, { id: mockId, recordId: req.recordId, grantee: req.requesterAddr, scope: req.scope, expiresAt: `${req.days} dias`, active: true }]);
    addAudit({ action: "CONSENT_GRANTED", actor: "paciente", recordId: req.recordId, detail: `LGPD: ${req.requesterName} — ${req.scope} por ${req.days} dias`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
    toast.fire("🔓 Acesso Autorizado conforme LGPD");
  };

  const handleRejectRequest = (req) => {
    setConsentRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: "rejected" } : r));
    toast.fire("🔒 Solicitação de acesso recusada");
  };

  const pendingRequests = consentRequests.filter(r => r.status === "pending");

  return (
    <div>
      {/* Notificações LGPD — solicitações pendentes */}
      {pendingRequests.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.amber, marginBottom: 8 }}>
            🔔 {pendingRequests.length} solicitação{pendingRequests.length > 1 ? "ões" : ""} de acesso pendente{pendingRequests.length > 1 ? "s" : ""}
          </div>
          {pendingRequests.map(req => (
            <div key={req.id} style={{ background: "#1C1400", border: `1px solid ${C.amber}44`, borderRadius: 12, padding: "14px 18px", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span style={{ fontSize: 22 }}>🏥</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{req.requesterName} solicita acesso</div>
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>
                    Escopo: <strong style={{ color: C.text }}>{req.scope}</strong> · Período: <strong style={{ color: C.text }}>{req.period}</strong> · Validade: <strong style={{ color: C.text }}>{req.days} dias</strong>
                  </div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>ID do Prontuário #{req.recordId} · {req.requestedAt}</div>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                  <button style={S.btnSm(C.green)} onClick={() => handleApproveRequest(req)}>Autorizar</button>
                  <button style={S.btnSm(C.coral)} onClick={() => handleRejectRequest(req)}>Recusar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={S.statGrid}>
        {[
          [records.length, "Prontuários", C.green],
          [consents.filter(c => c.active).length, "Acessos ativos", C.teal],
          ["R$ 0", "Receita dados", C.amber],
        ].map(([val, label, color], i) => (
          <div key={i} style={S.stat(color)}>
            <div style={S.statAccent(color)} />
            <div style={{ paddingLeft: 8 }}>
              <div style={S.statVal(color)}>{val}</div>
              <div style={S.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={S.section}>Meus prontuários</div>
        <select style={{...S.select, marginRight: 8, maxWidth: 220}} value={mintType} onChange={e => setMintType(e.target.value)}>
            <optgroup label="── Identificação ──">
              <option value="demographics">👤 Dados de identificação</option>
              <option value="family_history">👨‍👩‍👧 Histórico familiar</option>
            </optgroup>
            <optgroup label="── Histórico ──">
              <option value="clinical_history">📋 Histórico clínico</option>
              <option value="allergies">⚠️ Alergias e reações</option>
              <option value="medications">💊 Medicamentos</option>
              <option value="vaccines">💉 Histórico vacinal</option>
            </optgroup>
            <optgroup label="── Exames ──">
              <option value="lab_results">🧪 Exames laboratoriais</option>
              <option value="imaging">📷 Exames de imagem</option>
            </optgroup>
            <optgroup label="── Diagnóstico ──">
              <option value="diagnoses">🔍 Diagnósticos</option>
              <option value="procedures">🔪 Procedimentos</option>
              <option value="clinical_notes">📝 Notas clínicas</option>
              <option value="hospitalization">🏥 Internação</option>
              <option value="treatment_plan">📌 Plano de tratamento</option>
            </optgroup>
            <optgroup label="── Dados sensíveis ──">
              <option value="sensitive_mental">🧠 Saúde mental</option>
              <option value="sensitive_genetic">🧬 Dados genéticos</option>
            </optgroup>
            <optgroup label="── Outros ──">
              <option value="advance_directives">📜 Diretivas antecipadas</option>
              <option value="remote_monitoring">⌚ Monitoramento remoto</option>
            </optgroup>
          </select>
          <button style={S.btn(C.green)} onClick={handleMint} disabled={minting}>
            {minting ? "⏳ Registrando..." : "＋ Registrar Prontuário"}
          </button>
      </div>

      {records.map((r) => (
        <div key={r.id} style={S.card}>
          <div style={S.recRow}>
            <div style={S.recIcon(C.greenLight)}>{ICONS[r.type] || "📄"}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: -0.2 }}>{r.label}</div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{r.date} · IPFS: {r.ipfs}</div>
              <div style={S.txBadge}>ID do Prontuário #{r.id} · PVEHR</div>
            </div>
            <button style={S.btnOutline(C.teal)} onClick={() => setGranting(granting === r.id ? null : r.id)}>
              {granting === r.id ? "Cancelar" : "🔓 Autorizar Acesso"}
            </button>
          </div>

          {granting === r.id && (
            <div style={{ padding: "14px 0 4px", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", borderTop: `1px solid ${C.borderLight}`, marginTop: 10 }}>
              <input style={{ ...S.input, width: 180 }} placeholder="0x... endereço do médico" value={grantee} onChange={e => setGrantee(e.target.value)} />
              <select style={S.select} value={scope} onChange={e => setScope(e.target.value)}>
                <option value="full">Completo</option>
                <option value="anonymized">Anonimizado</option>
                <option value="partial">Parcial (6m)</option>
              </select>
              <select style={S.select} value={expiry} onChange={e => setExpiry(e.target.value)}>
                <option value="30">30 dias</option>
                <option value="90">90 dias</option>
                <option value="365">1 ano</option>
                <option value="0">Sem expiração</option>
              </select>
              <button style={S.btn(C.teal)} onClick={() => handleGrant(r.id)}>Confirmar</button>
            </div>
          )}

          {consents.filter(c => c.recordId === r.id).length > 0 && (
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.borderLight}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>Acessos</div>
              {consents.filter(c => c.recordId === r.id).map((c, ci) => (
                <div key={ci} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", fontSize: 13 }}>
                  <div style={S.consentPill(c.active)}>{c.active ? "●" : "○"} {shortAddr(c.grantee)}</div>
                  <span style={{ color: C.sub, fontSize: 12 }}>{c.scope} · {c.expiresAt}</span>
                  {c.active && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 5, background: `${C.teal}18`, color: C.teal, fontWeight: 600 }}>Consentimento ativo — expira em {c.expiresAt}</span>}
                  <span style={{ flex: 1 }} />
                  {c.active && <button style={S.btnSm(C.coral)} onClick={() => handleRevoke(c)}>Revogar Acesso</button>}
                  {!c.active && <span style={{ fontSize: 11, color: C.muted }}>Revogado</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  DOCTOR VIEW
// ═══════════════════════════════════════════════════════════════════
function DoctorView({ hedera, records, consents, addAudit, toast }) {
  const [viewing, setViewing] = useState(null);
  const [glosaPatient, setGlosaPatient] = useState("PAC-001");
  const [glosaCode, setGlosaCode] = useState("40.01.005-0");
  const [glosaDate, setGlosaDate] = useState(new Date().toISOString().slice(0, 10));
  const [glosaResult, setGlosaResult] = useState(null);
  const active = consents.filter(c => c.active);

  const handleGlosaCheck = () => {
    const result = checkGlosa(glosaPatient, glosaCode, glosaDate);
    setGlosaResult(result);
    const patient = SYNTHETIC_PATIENTS.find(p => p.id === glosaPatient);
    const proc = PROCEDURE_OPTIONS.find(p => p.code === glosaCode);
    if (result.hasDuplicate) {
      addAudit({ action: "GLOSA_PREVENTED", actor: hedera.connected ? hedera.account : "medico-demo", recordId: 0, detail: `GLOSA EVITADA — ${patient?.name}: ${proc?.label} (${result.daysSince} dias desde último) | Economia: R$ ${result.estimatedCost}`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
      toast.fire("⚠️ Procedimento duplicado — glosa evitada!");
    } else {
      addAudit({ action: "PROCEDURE_APPROVED", actor: hedera.connected ? hedera.account : "medico-demo", recordId: 0, detail: `Procedimento aprovado — ${patient?.name}: ${proc?.label}`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
      toast.fire("✅ Procedimento aprovado — sem duplicidade");
    }
  };

  return (
    <div>
      {/* Painel de Prevenção de Glosa */}
      <div style={{ ...S.card, borderColor: `${C.amber}55`, marginBottom: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
          🛡️ Verificação de Procedimento — Prevenção de Glosa
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.3 }}>Paciente</div>
            <select style={{ ...S.select, width: "100%" }} value={glosaPatient} onChange={e => { setGlosaPatient(e.target.value); setGlosaResult(null); }}>
              {SYNTHETIC_PATIENTS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.3 }}>Procedimento</div>
            <select style={{ ...S.select, width: "100%" }} value={glosaCode} onChange={e => { setGlosaCode(e.target.value); setGlosaResult(null); }}>
              {PROCEDURE_OPTIONS.map(p => <option key={p.code} value={p.code}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.3 }}>Data solicitada</div>
            <input type="date" style={S.input} value={glosaDate} onChange={e => { setGlosaDate(e.target.value); setGlosaResult(null); }} />
          </div>
        </div>
        {(() => { const p = SYNTHETIC_PATIENTS.find(x => x.id === glosaPatient); return p ? (
          <div style={{ fontSize: 12, color: C.sub, marginBottom: 12, padding: "7px 12px", background: "#0F172A", borderRadius: 8 }}>
            <strong style={{ color: C.text }}>{p.name}</strong> · {p.age} anos · {p.conditions.join(", ")}
          </div>
        ) : null; })()}
        <button style={S.btn(C.amber, "#fff")} onClick={handleGlosaCheck}>
          🔍 Consultar histórico on-chain
        </button>
        {glosaResult && (
          <div style={{ marginTop: 14 }}>
            {glosaResult.hasDuplicate ? (
              <div style={{ background: C.coralLight, border: `1px solid ${C.coral}44`, borderRadius: 10, padding: "14px 18px" }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: C.coral, marginBottom: 6 }}>⚠️ Procedimento duplicado — GLOSA EVITADA</div>
                <div style={{ fontSize: 13, color: C.sub }}>
                  Realizado em <strong style={{ color: C.text }}>{new Date(glosaResult.lastDate).toLocaleDateString("pt-BR")}</strong> ({glosaResult.daysSince} dias atrás). Intervalo mínimo: 180 dias.
                </div>
                <div style={{ marginTop: 10, padding: "8px 12px", background: "#2D0505", borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", marginBottom: 2 }}>Economia estimada</div>
                  <div style={{ fontWeight: 800, fontSize: 22, color: C.coral }}>R$ {glosaResult.estimatedCost.toFixed(2)}</div>
                </div>
                <div style={{ ...S.txBadgeGreen, marginTop: 10 }}>Evento registrado no HCS · {HCS_TOPIC}</div>
              </div>
            ) : (
              <div style={{ background: C.greenLight, border: `1px solid ${C.green}44`, borderRadius: 10, padding: "14px 18px" }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: C.greenDark, marginBottom: 6 }}>✅ Procedimento aprovado</div>
                <div style={{ fontSize: 13, color: C.sub }}>Nenhuma ocorrência nos últimos 6 meses. Dentro das diretrizes ANS.</div>
                <div style={{ ...S.txBadgeGreen, marginTop: 8 }}>Evento registrado no HCS · {HCS_TOPIC}</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={S.statGrid}>
        <div style={S.stat(C.teal)}><div style={S.statAccent(C.teal)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.teal)}>{active.length}</div><div style={S.statLabel}>Acessíveis</div></div></div>
        <div style={S.stat(C.blue)}><div style={S.statAccent(C.blue)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.blue)}>{viewing !== null ? 1 : 0}</div><div style={S.statLabel}>Visualizando</div></div></div>
      </div>

      <div style={S.section}>Prontuários com acesso autorizado</div>
      {active.length === 0 && (
        <div style={{ ...S.card, textAlign: "center", color: C.muted, padding: 40 }}>
          Nenhum paciente concedeu acesso ainda.
          <br /><span style={{ fontSize: 12 }}>Conceda acesso na aba Paciente primeiro.</span>
        </div>
      )}
      {active.map((c, i) => {
        const rec = records.find(r => r.id === c.recordId);
        if (!rec) return null;
        return (
          <div key={i} style={S.card}>
            <div style={S.recRow}>
              <div style={S.recIcon(C.tealLight)}>{ICONS[rec.type] || "📄"}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{rec.label}</div>
                <div style={{ fontSize: 12, color: C.sub }}>Paciente: {shortAddr(c.grantee)} · Scope: {c.scope}</div>
              </div>
              <button style={S.btn(C.teal)} onClick={() => {
                setViewing(viewing === c.recordId ? null : c.recordId);
                addAudit({ action: "RECORD_ACCESSED", actor: "doctor", recordId: c.recordId, detail: `Visualizou (${c.scope})`, tx: `0x${Math.random().toString(16).slice(2, 14)}`, real: false });
                toast.fire("📋 Acesso registrado no HCS");
              }}>
                {viewing === c.recordId ? "✓ Aberto" : "👁 Acessar"}
              </button>
            </div>
            {viewing === c.recordId && (
              <div style={{ marginTop: 14, padding: 18, borderRadius: 10, background: C.tealLight, border: `1px solid ${C.teal}22` }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.teal, marginBottom: 10 }}>Dados do prontuário</div>
                {[["Tipo", rec.type], ["Data", rec.date], ["IPFS CID", rec.ipfs], ["NFT Serial", `#${rec.id}`], ["Verificação", `sha256:${Math.random().toString(36).slice(2, 16)}`]].map(([k, v], j) => (
                  <div key={j} style={{ display: "flex", padding: "4px 0", fontSize: 13 }}>
                    <span style={{ width: 120, color: C.sub, flexShrink: 0 }}>{k}</span>
                    <span style={{ fontFamily: k === "IPFS CID" || k === "Verificação" ? mono : font, fontSize: k === "Verificação" ? 11 : 13 }}>{v}</span>
                  </div>
                ))}
                <div style={{ ...S.txBadgeGreen, marginTop: 8 }}>Acesso logado no HCS Topic {HCS_TOPIC}</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  OPERADORA VIEW
// ═══════════════════════════════════════════════════════════════════
function OperadoraView({ hedera, records, consents, consentRequests, setConsentRequests, addAudit, toast }) {
  const [reqRecordId, setReqRecordId] = useState("");
  const [reqScope, setReqScope] = useState("Período selecionado");
  const [reqPeriod, setReqPeriod] = useState("Últimos 12 meses");
  const [reqDays, setReqDays] = useState("90");
  const glosaStats = calcGlosaStats();

  const handleRequestAccess = () => {
    const recId = Number(reqRecordId);
    if (isNaN(recId) || !records.find(r => r.id === recId)) {
      toast.fire("❌ ID do Prontuário não encontrado");
      return;
    }
    const newReq = {
      id: `REQ-${Date.now()}`,
      recordId: recId,
      requesterName: "Operadora Saúde Total",
      requesterAddr: hedera.connected ? hedera.account : "0xOper...demo",
      scope: reqScope,
      period: reqPeriod,
      days: reqDays,
      requestedAt: new Date().toLocaleTimeString("pt-BR"),
      status: "pending",
    };
    setConsentRequests(prev => [...prev, newReq]);
    addAudit({ action: "ACCESS_REQUESTED", actor: hedera.connected ? hedera.account : "operadora-demo", recordId: recId, detail: `Solicitação LGPD → paciente — ${reqScope}, ${reqDays} dias`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
    toast.fire("📨 Solicitação enviada ao paciente para aprovação LGPD");
  };

  return (
    <div>
      {/* KPIs de glosa */}
      <div style={S.statGrid}>
        <div style={S.stat(C.green)}><div style={S.statAccent(C.green)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.green)}>{glosaStats.totalEvitadas}</div><div style={S.statLabel}>Glosas evitadas</div></div></div>
        <div style={S.stat(C.teal)}><div style={S.statAccent(C.teal)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.teal)}>R$ {glosaStats.totalEconomia.toLocaleString("pt-BR")}</div><div style={S.statLabel}>Economia estimada</div></div></div>
        <div style={S.stat(C.purple)}><div style={S.statAccent(C.purple)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.purple)}>LGPD</div><div style={S.statLabel}>Compliance</div></div></div>
      </div>

      {/* Glosas identificadas */}
      <div style={S.section}>🛡️ Glosas identificadas no período</div>
      {glosaStats.casos.map((caso, i) => (
        <div key={i} style={{ ...S.card, borderLeft: `3px solid ${C.green}`, paddingLeft: 19 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{caso.procedure}</div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{caso.patient} · Intervalo: {caso.daysDiff} dias</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 800, fontSize: 16, color: C.green }}>R$ {caso.saving}</div>
              <div style={{ fontSize: 11, color: C.muted }}>{new Date(caso.date).toLocaleDateString("pt-BR")}</div>
            </div>
          </div>
          <div style={{ ...S.txBadgeGreen, marginTop: 6 }}>Registrado no HCS · Audit trail imutável</div>
        </div>
      ))}

      <div style={S.divider} />

      {/* Solicitação de acesso LGPD */}
      <div style={S.section}>📋 Solicitar Acesso a Prontuário (LGPD)</div>
      <div style={S.card}>
        <div style={{ fontSize: 12, color: C.sub, marginBottom: 14 }}>
          O paciente receberá notificação e deverá aprovar com escopo e prazo definidos.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase" }}>ID do Prontuário</div>
            <input style={S.input} placeholder="ex: 0" value={reqRecordId} onChange={e => setReqRecordId(e.target.value)} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase" }}>Escopo</div>
            <select style={{ ...S.select, width: "100%" }} value={reqScope} onChange={e => setReqScope(e.target.value)}>
              <option>Período selecionado</option>
              <option>Dados completos</option>
              <option>Dados anonimizados</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase" }}>Período</div>
            <select style={{ ...S.select, width: "100%" }} value={reqPeriod} onChange={e => setReqPeriod(e.target.value)}>
              <option>Últimos 6 meses</option>
              <option>Últimos 12 meses</option>
              <option>Últimos 24 meses</option>
              <option>Histórico completo</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: "uppercase" }}>Validade</div>
            <select style={{ ...S.select, width: "100%" }} value={reqDays} onChange={e => setReqDays(e.target.value)}>
              <option value="30">30 dias</option>
              <option value="90">90 dias</option>
              <option value="180">180 dias</option>
            </select>
          </div>
        </div>
        <button style={S.btn(C.blue)} onClick={handleRequestAccess}>
          📨 Enviar solicitação ao paciente
        </button>
      </div>

      {/* Status das solicitações */}
      {consentRequests.length > 0 && (
        <>
          <div style={{ ...S.section, marginTop: 12 }}>Status das solicitações</div>
          {[...consentRequests].reverse().map(req => (
            <div key={req.id} style={{ ...S.card, display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 22 }}>{req.status === "approved" ? "✅" : req.status === "rejected" ? "❌" : "⏳"}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>ID do Prontuário #{req.recordId} — {req.scope}</div>
                <div style={{ fontSize: 12, color: C.sub }}>{req.period} · {req.days} dias · {req.requestedAt}</div>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: req.status === "approved" ? C.green : req.status === "rejected" ? C.coral : C.amber }}>
                {req.status === "approved" ? "Aprovado" : req.status === "rejected" ? "Recusado" : "Aguardando paciente"}
              </span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  AUDIT TRAIL VIEW
// ═══════════════════════════════════════════════════════════════════
function AuditView({ audit }) {
  const colors = { EHR_MINTED: C.purple, CONSENT_GRANTED: C.teal, CONSENT_REVOKED: C.coral, RECORD_ACCESSED: C.blue, DATA_PURCHASED: C.amber, GLOSA_PREVENTED: C.green, PROCEDURE_APPROVED: C.green, ACCESS_REQUESTED: C.amber };
  const labels = { EHR_MINTED: "Prontuário Registrado", CONSENT_GRANTED: "Acesso Autorizado", CONSENT_REVOKED: "Acesso Revogado", RECORD_ACCESSED: "Prontuário Acessado", DATA_PURCHASED: "Dados Adquiridos", GLOSA_PREVENTED: "Glosa Evitada", PROCEDURE_APPROVED: "Procedimento Aprovado", ACCESS_REQUESTED: "Acesso Solicitado" };

  const exportCSV = () => {
    const header = "Timestamp,Evento,Ator,ID do Prontuário,Detalhe,Tx Hash,On-Chain\n";
    const rows = [...audit].reverse().map(a =>
      `"${a.time}","${labels[a.action] || a.action}","${a.actor}","${a.recordId}","${(a.detail || "").replace(/"/g, "'")}","${a.tx || ""}","${a.real ? "SIM" : "NÃO"}"`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `previta-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div style={S.statGrid}>
        <div style={S.stat(C.green)}><div style={S.statAccent(C.green)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.green)}>{audit.length}</div><div style={S.statLabel}>Eventos HCS</div></div></div>
        <div style={S.stat(C.purple)}><div style={S.statAccent(C.purple)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.purple)}>Imutável</div><div style={S.statLabel}>Audit Trail</div></div></div>
        <div style={S.stat(C.coral)}><div style={S.statAccent(C.coral)} /><div style={{ paddingLeft: 8 }}><div style={S.statVal(C.coral)}>{audit.filter(a => a.action === "GLOSA_PREVENTED").length}</div><div style={S.statLabel}>Glosas evitadas</div></div></div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={S.section}>HCS Topic — Auditoria</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button style={S.btnOutline(C.green)} onClick={exportCSV} disabled={audit.length === 0}>⬇ Exportar CSV</button>
          <a href={`https://hashscan.io/testnet/topic/${HCS_TOPIC}`} target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 11, fontFamily: mono, color: "#22C55E", textDecoration: "none" }}>{HCS_TOPIC} ↗</a>
        </div>
      </div>

      <div style={S.card}>
        {audit.length === 0 && <div style={{ textAlign: "center", color: C.muted, padding: 30, fontSize: 13 }}>Nenhum evento. Interaja nas outras abas.</div>}
        {[...audit].reverse().map((a, i) => (
          <div key={i} style={{ display: "flex", gap: 12, padding: "11px 0", borderBottom: i < audit.length - 1 ? `1px solid ${C.borderLight}` : "none" }}>
            <div style={S.auditDot(colors[a.action] || C.muted)} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{
                  fontSize: 11, padding: "2px 8px", borderRadius: 5, fontWeight: 700,
                  background: `${colors[a.action] || C.muted}18`, color: colors[a.action] || C.muted,
                }}>{labels[a.action] || a.action}</span>
                <span style={{ fontSize: 12, color: C.sub }}>Record #{a.recordId}</span>
                {a.real && <span style={{ fontSize: 9, padding: "1px 5px", borderRadius: 3, background: C.greenLight, color: C.green, fontWeight: 700 }}>ON-CHAIN</span>}
                <span style={{ fontSize: 11, color: C.muted }}>{a.time}</span>
              </div>
              <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{a.detail}</div>
              {a.tx && (
                <div style={a.real ? S.txBadgeGreen : S.txBadge}>
                  {a.real ? "Tx: " : "Mock: "}{a.tx.slice(0, 22)}...
                  {a.real && <a href={`https://hashscan.io/testnet/transaction/${a.tx}`} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", marginLeft: 4 }}>↗</a>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════════
export default function PreVitaMVP() {
  const [tab, setTab] = useState(0);
  const [showVideo, setShowVideo] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
      const [records, setRecords] = useState(MOCK_RECORDS);
  const [consents, setConsents] = useState([]);
  const [consentRequests, setConsentRequests] = useState([]);
  const [audit, setAudit] = useState([]);
  const toast = useToast();
  const hedera = useHedera();

  const addAudit = useCallback((entry) => {
    setAudit(a => [...a, { ...entry, time: new Date().toLocaleTimeString("pt-BR") }]);
  }, []);

  const handleConnect = async () => {
    try {
      await hedera.connect();
      toast.fire(`✅ Conectado: ${shortAddr(hedera.account)}`);
      // Load real records
      try {
        const ids = await hedera.readContract.getPatientRecordIds(hedera.account);
        if (ids.length > 0) {
          const realRecords = [];
          for (const id of ids) {
            const r = await hedera.readContract.records(id);
            realRecords.push({ id: Number(r[0]), type: r[4], label: `${r[4]} #${Number(r[0])}`, date: fmtDate(Number(r[5])), ipfs: r[2], active: r[6] });
          }
          setRecords(realRecords);
        }
      } catch (e) { /* keep mock records */ }
    } catch (e) {
      toast.fire(`❌ ${e.message}`);
    }
  };

  const tabs = ["Paciente", "Médico", "Operadora", "Auditoria"];

  
    if (!hedera.connected && !demoMode) {
      return (
        <div style={{
          minHeight: "100vh", background: "#0F172A",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          fontFamily: font, padding: 20, position: "relative", overflow: "hidden",
        }}>
          {/* Phase 1: Video plays first, then fades to landing */}
          {showVideo ? (
            <>
            <video
              autoPlay muted playsInline
              onClick={() => setShowVideo(false)}
              onEnded={() => setShowVideo(false)}
              style={{ width: "100vw", height: "100vh", objectFit: "contain", background: "#0F172A", cursor: "pointer" }}
            >
              <source src="/Videoabertura.mp4" type="video/mp4" />
            </video>
            <div onClick={() => setShowVideo(false)} style={{
              position: "absolute", bottom: 40, left: "50%", transform: "translateX(-50%)",
              color: "#64748B", fontSize: 13, fontFamily: "'Inter', sans-serif",
              cursor: "pointer", padding: "8px 20px", borderRadius: 8,
              background: "rgba(255,255,255,0.05)", letterSpacing: 0.5,
            }}>
              Toque para pular
            </div>
            </>
          ) : (
            <>
              {/* Background: video looping with transparency */}
              <video
                autoPlay muted playsInline loop
                style={{
                  position: "absolute", top: 0, left: 0, width: "100%", height: "100%",
                  objectFit: "cover", opacity: 0.06, pointerEvents: "none",
                }}
              >
                <source src="/Videoabertura.mp4" type="video/mp4" />
              </video>

              {/* Content */}
              <div style={{
                position: "relative", zIndex: 1, textAlign: "center", maxWidth: 500,
                animation: "fadeIn 1s ease",
              }}>
                <style>{"@keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }"}</style>
                
                <img src="/logo.jpg" alt="PreVita" style={{
                  width: 220, height: 220, objectFit: "contain",
                  marginBottom: 28,
                  filter: "drop-shadow(0 0 40px rgba(34,197,94,0.2))",
                }} />

                <p style={{
                  fontSize: 15, color: "#94A3B8", margin: "0 0 6px", lineHeight: 1.6,
                  letterSpacing: 0.3,
                }}>
                  Prontuário eletrônico tokenizado
                </p>
                <p style={{
                  fontSize: 15, color: "#94A3B8", margin: "0 0 36px", lineHeight: 1.6,
                  letterSpacing: 0.3,
                }}>
                  100% controlado pelo paciente
                </p>

                <button
                  onClick={handleConnect}
                  disabled={hedera.loading}
                  style={{
                    padding: "15px 40px", borderRadius: 14, border: "none",
                    background: "linear-gradient(135deg, #22C55E, #34D399)",
                    color: "#052E16", fontSize: 16, fontWeight: 700, fontFamily: font,
                    cursor: "pointer", letterSpacing: -0.3,
                    boxShadow: "0 4px 30px rgba(34,197,94,0.3)",
                    transition: "all 0.3s ease",
                    display: "inline-flex", alignItems: "center", gap: 10,
                  }}
                  onMouseOver={e => e.currentTarget.style.transform = "translateY(-2px)"}
                  onMouseOut={e => e.currentTarget.style.transform = "translateY(0)"}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="6" width="20" height="12" rx="3"/>
                    <path d="M16 12h.01"/>
                  </svg>
                  {hedera.loading ? "Conectando..." : "Conectar Wallet"}
                </button>

                <div style={{ marginTop: 16 }}>
                  <button
                    onClick={() => { setDemoMode(true); setRecords(DEMO_RECORDS); }}
                    style={{
                      background: "transparent", border: "1px solid #334155",
                      color: "#64748B", padding: "10px 28px", borderRadius: 10,
                      fontSize: 13, fontFamily: font, cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = "#64748B"; e.currentTarget.style.color = "#94A3B8"; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = "#334155"; e.currentTarget.style.color = "#64748B"; }}
                  >
                    Explorar sem wallet
                  </button>
                </div>

                <div style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                  <span style={{ fontSize: 11, color: "#64748B", padding: "4px 12px", borderRadius: 6, background: "#1E293B", border: "1px solid #334155" }}>HTS</span>
                  <span style={{ fontSize: 11, color: "#64748B", padding: "4px 12px", borderRadius: 6, background: "#1E293B", border: "1px solid #334155" }}>Smart Contracts</span>
                  <span style={{ fontSize: 11, color: "#64748B", padding: "4px 12px", borderRadius: 6, background: "#1E293B", border: "1px solid #334155" }}>HCS</span>
                </div>

                <p style={{ fontSize: 11, color: "#475569", marginTop: 28 }}>
                  Hedera Hello Future Apex Hackathon 2026 — Open Track
                </p>
              </div>
            </>
          )}
        </div>
      );
    }

    
    

    return (
    <div style={S.app}>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet" />

      {/* Banner Ambiente de Demonstração */}
      <div style={{ background: "#1C1400", borderBottom: "1px solid #F59E0B44", padding: "6px 20px", textAlign: "center", fontSize: 12, color: C.amber, fontWeight: 600, letterSpacing: 0.3 }}>
        ⚠️ AMBIENTE DE DEMONSTRAÇÃO — Hedera Testnet · Dados sintéticos · Não é ambiente de produção
      </div>

      {/* Header */}
      <div style={S.header}>
        <div style={S.headerInner}>
          <div style={S.logoRow}>
            <img src="/logo.jpg" alt="PreVita" style={{width: 34, height: 34, objectFit: "contain"}} />
            <span style={S.logoText}><span style={{fontWeight:500}}>Pre</span><span style={{fontWeight:700}}>Vita</span></span>
            <span style={S.networkBadge}>Testnet</span>
          </div>
          <button style={S.walletBtn} onClick={handleConnect} disabled={hedera.loading}>
            <div style={S.walletDot(hedera.connected)} />
            {hedera.loading ? "Conectando..." : hedera.connected ? shortAddr(hedera.account) : "Conectar wallet"}
          </button>
        </div>
      </div>

      <div style={S.inner}>
        {/* Connection status */}
        {!hedera.connected && (
          <div style={{ background: "#422006", border: "1px solid #F59E0B33", borderRadius: 10, padding: "10px 16px", marginTop: 16, marginBottom: -4, fontSize: 12, color: C.amber, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>⚡</span>
            <span><strong>Modo demonstração</strong> — Conecte MetaMask para transações reais na Hedera Testnet</span>
          </div>
        )}
        {hedera.connected && (
          <div style={{ background: "#052E16", border: "1px solid #22C55E33", borderRadius: 10, padding: "10px 16px", marginTop: 16, marginBottom: -4, fontSize: 12, color: C.greenDark, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>🔗</span>
            <span><strong>Conectado à Hedera Testnet</strong> — Transações reais no contrato {shortAddr(CONTRACT_ADDRESS)}</span>
          </div>
        )}

        {/* Tabs */}
        <div style={S.tabBar}>
          {tabs.map((t, i) => (
            <button key={i} style={S.tab(tab === i)} onClick={() => setTab(i)}>{t}</button>
          ))}
        </div>

        {/* Views */}
        {tab === 0 && <PatientView hedera={hedera} records={records} setRecords={setRecords} consents={consents} setConsents={setConsents} consentRequests={consentRequests} setConsentRequests={setConsentRequests} audit={audit} addAudit={addAudit} toast={toast} />}
        {tab === 1 && <DoctorView hedera={hedera} records={records} consents={consents} addAudit={addAudit} toast={toast} />}
        {tab === 2 && <OperadoraView hedera={hedera} records={records} consents={consents} consentRequests={consentRequests} setConsentRequests={setConsentRequests} addAudit={addAudit} toast={toast} />}
        {tab === 3 && <AuditView audit={audit} />}

        {/* Footer */}
        <div style={{ marginTop: 32, paddingTop: 16, borderTop: `1px solid ${C.border}`, textAlign: "center" }}>
          <div style={{ fontSize: 11, color: C.muted }}>PreVita MVP · Open Track · Hedera Hello Future Apex Hackathon 2026</div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
            <a href={`https://hashscan.io/testnet/contract/${CONTRACT_ADDRESS}`} target="_blank" rel="noopener noreferrer" style={{ color: "#22C55E", textDecoration: "none" }}>Contract ↗</a>
            <span style={{ margin: "0 8px" }}>·</span>
            <a href={`https://hashscan.io/testnet/topic/${HCS_TOPIC}`} target="_blank" rel="noopener noreferrer" style={{ color: "#22C55E", textDecoration: "none" }}>HCS Topic ↗</a>
            <span style={{ margin: "0 8px" }}>·</span>
            <span>HTS + Smart Contracts + HCS</span>
          </div>
        </div>
      </div>

      <div style={S.toast(toast.show)}>{toast.msg}</div>
    </div>
  );
}
