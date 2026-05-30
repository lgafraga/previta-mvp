import { useState, useEffect, useCallback, useRef } from "react";
import * as Sentry from '@sentry/react';
import { CookieConsent } from './components/CookieConsent';
import { HubSpotTracking } from './components/HubSpotTracking';
import { LinkedInInsight } from './components/LinkedInInsight';
import { ErrorPage } from './components/ErrorPage';

// ─── HEDERA CONFIG ───────────────────────────────────────────────────────────
const CONTRACT_ADDRESS = "0x50837350Fe22238CA041701E06Cf2010baD1C2C0";
const HCS_TOPIC        = "0.0.8280571";
const CHAIN_ID_HEX     = "0x128";
const RPC              = "https://testnet.hashio.io/api";
const MIRROR           = "https://testnet.mirrornode.hedera.com";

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

let ethersLib = null;
const getEthers = async () => {
  if (!ethersLib) ethersLib = await import("ethers");
  return ethersLib;
};

// ─── DESIGN TOKENS ───────────────────────────────────────────────────────────
const C = {
  bg:         "#04090F",
  bgAlt:      "#070E18",
  surface:    "#0B1625",
  surfaceHi:  "#0F1E33",
  surfaceEl:  "#132440",
  border:     "#172B42",
  borderHi:   "#234060",
  text:       "#E8F0FF",
  textSub:    "#6888A8",
  textMuted:  "#334D68",
  green:      "#22C55E",
  greenDim:   "#061410",
  greenMid:   "#0F3820",
  teal:       "#34D399",
  tealDim:    "#041C18",
  amber:      "#F59E0B",
  amberDim:   "#160C00",
  red:        "#EF4444",
  redDim:     "#180404",
  navy:       "#0A2F5E",
  navyHi:     "#0E3D7A",
  white:      "#FFFFFF",
};

const font     = `'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif`;
const fontHead = `'Syne', sans-serif`;
const mono     = `'DM Mono', 'Fira Code', monospace`;

// ─── UTILS ───────────────────────────────────────────────────────────────────
const sleep      = (ms) => new Promise((r) => setTimeout(r, ms));
const shortAddr  = (a) => a ? `${a.slice(0, 6)}···${a.slice(-4)}` : "—";
const fmtDate    = (ts) => {
  const d = typeof ts === "number" ? new Date(ts * 1000) : new Date(ts);
  return d.toLocaleDateString("pt-BR");
};

// ─── SVG ICONS ───────────────────────────────────────────────────────────────
const Ico = {
  wallet:   (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="6" width="22" height="14" rx="3"/><path d="M1 10h22"/><circle cx="17" cy="14" r="1.5" fill="currentColor" stroke="none"/></svg>,
  plus:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  unlock:   (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>,
  lock:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  eye:      (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  shield:   (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  check:    (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  x:        (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  download: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  external: (s = 12) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>,
  user:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  file:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  activity: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  alert:    (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  building: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="15" rx="1"/><path d="M16 22V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v18"/></svg>,
  search:   (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  send:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  bell:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  hash:     (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>,
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {
  // ── Layout
  app: {
    fontFamily: font, background: C.bg, minHeight: "100vh", color: C.text,
    WebkitFontSmoothing: "antialiased", MozOsxFontSmoothing: "grayscale",
  },
  inner: { maxWidth: 920, margin: "0 auto", padding: "0 24px 60px" },

  // ── Top bar
  topBar: {
    position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(16px)",
    background: "rgba(4,9,15,0.88)", borderBottom: `1px solid ${C.border}`,
  },
  topBarInner: {
    maxWidth: 920, margin: "0 auto", padding: "0 24px",
    display: "flex", alignItems: "center", justifyContent: "space-between", height: 52,
  },
  logoRow: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: {
    width: 28, height: 28, borderRadius: 7,
    background: `linear-gradient(135deg, ${C.navy}, ${C.navyHi})`,
    display: "flex", alignItems: "center", justifyContent: "center",
    border: `1px solid ${C.borderHi}`,
  },
  logoText: {
    fontFamily: fontHead, fontWeight: 700, fontSize: 17, color: C.text, letterSpacing: "-0.02em",
  },
  envBadge: {
    fontFamily: mono, fontSize: 9, fontWeight: 500, letterSpacing: "0.08em",
    padding: "2px 7px", borderRadius: 4, border: `1px solid ${C.amber}44`,
    background: `${C.amber}0A`, color: C.amber, textTransform: "uppercase",
  },
  walletBtn: (connected) => ({
    display: "flex", alignItems: "center", gap: 7, padding: "6px 14px",
    borderRadius: 8, border: `1px solid ${connected ? C.green + "44" : C.border}`,
    background: connected ? `${C.green}0C` : C.surfaceHi,
    color: connected ? C.green : C.textSub, fontSize: 12, fontFamily: mono,
    fontWeight: 500, cursor: "pointer", transition: "all 0.2s", letterSpacing: "0.01em",
  }),
  walletDot: (connected) => ({
    width: 6, height: 6, borderRadius: "50%",
    background: connected ? C.green : C.textMuted,
    boxShadow: connected ? `0 0 6px ${C.green}88` : "none",
  }),

  // ── Demo banner
  demoBanner: {
    background: `${C.amber}0C`, borderBottom: `1px solid ${C.amber}22`,
    padding: "7px 24px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    fontSize: 11, fontFamily: mono, color: C.amber, letterSpacing: "0.04em",
  },

  // ── Nav tabs
  navWrap: { padding: "20px 0 0", marginBottom: 24 },
  navList: { display: "flex", gap: 2, borderBottom: `1px solid ${C.border}`, paddingBottom: 0 },
  navTab: (active) => ({
    display: "flex", alignItems: "center", gap: 7, padding: "10px 18px",
    fontSize: 13, fontWeight: active ? 600 : 400, fontFamily: font,
    color: active ? C.text : C.textSub, cursor: "pointer", border: "none",
    background: "transparent", borderBottom: active ? `2px solid ${C.green}` : "2px solid transparent",
    marginBottom: -1, transition: "all 0.18s", letterSpacing: "-0.01em",
  }),

  // ── Cards
  card: {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 12, padding: "20px 24px", marginBottom: 10,
  },
  cardElevated: {
    background: C.surfaceHi, border: `1px solid ${C.borderHi}`,
    borderRadius: 12, padding: "20px 24px", marginBottom: 10,
  },
  cardAccent: (color) => ({
    background: C.surface, borderRadius: 12, padding: "20px 24px", marginBottom: 10,
    borderLeft: `3px solid ${color}`, border: `1px solid ${C.border}`,
    borderLeftWidth: 3, borderLeftColor: color,
  }),

  // ── Section headings
  sectionHead: {
    fontFamily: fontHead, fontWeight: 700, fontSize: 13, color: C.textSub,
    textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14,
  },
  viewTitle: {
    fontFamily: fontHead, fontWeight: 700, fontSize: 22, color: C.text,
    letterSpacing: "-0.03em", marginBottom: 4,
  },
  viewSub: { fontSize: 13, color: C.textSub, marginBottom: 20, lineHeight: 1.5 },

  // ── Stats grid
  statGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 28 },
  statCard: {
    background: C.surfaceHi, border: `1px solid ${C.border}`,
    borderRadius: 12, padding: "18px 20px", position: "relative", overflow: "hidden",
  },
  statVal: (color) => ({
    fontFamily: fontHead, fontSize: 28, fontWeight: 700, color, letterSpacing: "-0.04em",
    lineHeight: 1.1, marginBottom: 4,
  }),
  statLabel: {
    fontSize: 11, color: C.textMuted, fontWeight: 500, letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  statBar: (color) => ({
    position: "absolute", bottom: 0, left: 0, right: 0, height: 2,
    background: `linear-gradient(90deg, ${color}66, ${color}11)`,
  }),

  // ── Buttons
  btnPrimary: {
    display: "inline-flex", alignItems: "center", gap: 7,
    padding: "9px 20px", borderRadius: 9, border: "none",
    background: C.green, color: C.greenDim, fontSize: 13, fontWeight: 600,
    fontFamily: font, cursor: "pointer", transition: "all 0.18s", letterSpacing: "-0.01em",
  },
  btnSecondary: {
    display: "inline-flex", alignItems: "center", gap: 7,
    padding: "9px 20px", borderRadius: 9, border: `1px solid ${C.borderHi}`,
    background: C.surfaceEl, color: C.text, fontSize: 13, fontWeight: 500,
    fontFamily: font, cursor: "pointer", transition: "all 0.18s",
  },
  btnGhost: (color = C.teal) => ({
    display: "inline-flex", alignItems: "center", gap: 7,
    padding: "8px 16px", borderRadius: 9, border: `1px solid ${color}44`,
    background: `${color}0A`, color, fontSize: 12, fontWeight: 500,
    fontFamily: font, cursor: "pointer", transition: "all 0.18s",
  }),
  btnDanger: {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: "6px 12px", borderRadius: 7, border: `1px solid ${C.red}44`,
    background: `${C.red}0A`, color: C.red, fontSize: 11, fontWeight: 500,
    fontFamily: font, cursor: "pointer", transition: "all 0.18s",
  },
  btnApprove: {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: "6px 14px", borderRadius: 7, border: "none",
    background: C.green, color: C.greenDim, fontSize: 11, fontWeight: 600,
    fontFamily: font, cursor: "pointer",
  },
  btnReject: {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: "6px 14px", borderRadius: 7, border: `1px solid ${C.border}`,
    background: "transparent", color: C.textSub, fontSize: 11, fontWeight: 500,
    fontFamily: font, cursor: "pointer",
  },

  // ── Forms
  fieldWrap: { marginBottom: 0 },
  fieldLabel: {
    display: "block", fontSize: 10, fontWeight: 600, color: C.textMuted,
    textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 5,
  },
  input: {
    width: "100%", boxSizing: "border-box", padding: "9px 13px",
    borderRadius: 8, border: `1px solid ${C.border}`, background: C.bgAlt,
    color: C.text, fontSize: 13, fontFamily: font, outline: "none",
    transition: "border-color 0.15s",
  },
  select: {
    width: "100%", padding: "9px 13px", borderRadius: 8, border: `1px solid ${C.border}`,
    background: C.bgAlt, color: C.text, fontSize: 13, fontFamily: font,
    outline: "none", cursor: "pointer",
  },

  // ── Record row
  recRow: { display: "flex", alignItems: "center", gap: 14 },
  recIcon: (color) => ({
    width: 38, height: 38, borderRadius: 10, border: `1px solid ${color}33`,
    background: `${color}0D`, display: "flex", alignItems: "center", justifyContent: "center",
    color, flexShrink: 0,
  }),
  recTitle: { fontWeight: 600, fontSize: 14, letterSpacing: "-0.02em", color: C.text },
  recMeta:  { fontSize: 11, color: C.textSub, marginTop: 2, fontFamily: mono },

  // ── Consent pill
  consentPill: (active) => ({
    display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px",
    borderRadius: 6, fontSize: 11, fontWeight: 500, fontFamily: mono,
    background: active ? `${C.teal}14` : `${C.textMuted}14`,
    color: active ? C.teal : C.textMuted,
    border: `1px solid ${active ? C.teal + "30" : C.border}`,
  }),

  // ── Badges
  badgeOnChain: {
    display: "inline-flex", alignItems: "center", gap: 4, fontSize: 9, fontFamily: mono,
    fontWeight: 600, padding: "2px 7px", borderRadius: 4, letterSpacing: "0.05em",
    background: `${C.green}14`, color: C.green, border: `1px solid ${C.green}30`,
    textTransform: "uppercase",
  },
  badgeMock: {
    display: "inline-flex", alignItems: "center", gap: 4, fontSize: 9, fontFamily: mono,
    fontWeight: 500, padding: "2px 7px", borderRadius: 4, letterSpacing: "0.05em",
    background: C.surfaceEl, color: C.textMuted, border: `1px solid ${C.border}`,
    textTransform: "uppercase",
  },
  txHash: {
    display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontFamily: mono,
    padding: "3px 9px", borderRadius: 5, background: C.surfaceEl, color: C.textSub,
    border: `1px solid ${C.border}`, letterSpacing: "0.02em",
  },

  // ── Audit timeline
  timelineWrap: { position: "relative" },
  timelineDot: (color) => ({
    width: 8, height: 8, borderRadius: "50%", background: color,
    flexShrink: 0, marginTop: 5, boxShadow: `0 0 0 3px ${color}22`,
  }),
  timelineEvent: {
    display: "flex", gap: 14, padding: "14px 0",
    borderBottom: `1px solid ${C.border}`,
  },

  // ── Status result panel
  resultPanel: (variant) => {
    const cfg = {
      danger:  { bg: C.redDim,   border: `${C.red}30`,   color: C.red   },
      success: { bg: C.greenDim, border: `${C.green}30`, color: C.green },
      warn:    { bg: C.amberDim, border: `${C.amber}30`, color: C.amber },
    }[variant];
    return {
      padding: "18px 22px", borderRadius: 12, marginTop: 14,
      background: cfg.bg, border: `1px solid ${cfg.border}`,
    };
  },
  resultTitle: (color) => ({
    fontFamily: fontHead, fontWeight: 700, fontSize: 16, color, marginBottom: 6,
    letterSpacing: "-0.02em",
  }),
  resultBody: { fontSize: 13, color: C.textSub, lineHeight: 1.6 },

  // ── Info row (key-value pairs)
  infoRow: { display: "flex", padding: "5px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13 },
  infoKey:  { width: 130, color: C.textMuted, flexShrink: 0, fontSize: 12 },
  infoVal:  { color: C.text },

  // ── Notification card
  notifCard: {
    background: `${C.amber}08`, border: `1px solid ${C.amber}2A`,
    borderRadius: 12, padding: "16px 20px", marginBottom: 10,
  },

  // ── Divider
  divider: { height: 1, background: C.border, margin: "16px 0" },

  // ── Empty state
  emptyState: {
    textAlign: "center", padding: "48px 0", color: C.textMuted, fontSize: 13, lineHeight: 1.7,
  },

  // ── Toast
  toast: (show) => ({
    position: "fixed", bottom: 28, left: "50%",
    transform: `translateX(-50%) translateY(${show ? 0 : 12}px)`,
    padding: "11px 22px", borderRadius: 10,
    background: C.surfaceEl, color: C.text, border: `1px solid ${C.borderHi}`,
    fontSize: 13, fontWeight: 500, fontFamily: font,
    boxShadow: "0 16px 48px rgba(0,0,0,0.5)", opacity: show ? 1 : 0,
    transition: "all 0.3s cubic-bezier(0.16,1,0.3,1)",
    pointerEvents: "none", zIndex: 300, maxWidth: "88vw", textAlign: "center",
    letterSpacing: "-0.01em",
  }),

  // ── Landing
  landing: {
    minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", fontFamily: font,
    padding: 24, position: "relative", overflow: "hidden",
  },
  landingContent: {
    position: "relative", zIndex: 1, textAlign: "center", maxWidth: 480,
    animation: "pv-fade 0.9s ease both",
  },
  landingH1: {
    fontFamily: fontHead, fontWeight: 700, fontSize: 30, color: C.text,
    letterSpacing: "-0.04em", lineHeight: 1.2, margin: "20px 0 10px",
  },
  landingSub: {
    fontSize: 15, color: C.textSub, lineHeight: 1.65, margin: "0 0 32px",
  },
};

// ─── HOOKS ───────────────────────────────────────────────────────────────────
function useToast() {
  const [msg, setMsg]   = useState("");
  const [show, setShow] = useState(false);
  const fire = useCallback((m) => {
    setMsg(m); setShow(true);
    setTimeout(() => setShow(false), 3200);
  }, []);
  return { msg, show, fire };
}

function useHedera() {
  const [account, setAccount]           = useState(null);
  const [contract, setContract]         = useState(null);
  const [readContract, setReadContract] = useState(null);
  const [loading, setLoading]           = useState(false);

  const connect = async () => {
    if (!window.ethereum) throw new Error("Instale MetaMask para continuar");
    setLoading(true);
    try {
      const ethers   = await getEthers();
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_ID_HEX }] });
      } catch (e) {
        if (e.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{ chainId: CHAIN_ID_HEX, chainName: "Hedera Testnet",
              nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
              rpcUrls: [RPC], blockExplorerUrls: ["https://hashscan.io/testnet"] }],
          });
        }
      }
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer   = await provider.getSigner();
      setAccount(accounts[0]);
      setContract(new ethers.Contract(CONTRACT_ADDRESS, ABI, signer));
      setReadContract(new ethers.Contract(CONTRACT_ADDRESS, ABI, new ethers.JsonRpcProvider(RPC)));
    } finally { setLoading(false); }
  };

  return { account, contract, readContract, connect, loading, connected: !!account };
}

// ─── DATA ────────────────────────────────────────────────────────────────────
const DEMO_RECORDS = [
  { id: 0, type: "clinical_history", label: "Histórico clínico",        date: new Date().toLocaleDateString("pt-BR"), ipfs: "QmDemoAbc1x", active: true },
  { id: 1, type: "lab_results",      label: "Exames laboratoriais",     date: new Date().toLocaleDateString("pt-BR"), ipfs: "QmDemoAbc2x", active: true },
  { id: 2, type: "diagnoses",        label: "Diagnósticos e problemas", date: new Date().toLocaleDateString("pt-BR"), ipfs: "QmDemoAbc3x", active: true },
];

const RECORD_TYPE_LABELS = {
  demographics: "Dados de identificação", family_history: "Histórico familiar",
  clinical_history: "Histórico clínico", allergies: "Alergias e reações adversas",
  medications: "Medicamentos e prescrições", vaccines: "Histórico vacinal",
  lab_results: "Exames laboratoriais", imaging: "Exames de imagem",
  diagnoses: "Diagnósticos", procedures: "Procedimentos e cirurgias",
  clinical_notes: "Notas de evolução", hospitalization: "Internação",
  treatment_plan: "Plano de tratamento", sensitive_mental: "Saúde mental",
  sensitive_genetic: "Dados genéticos", advance_directives: "Diretivas antecipadas",
  remote_monitoring: "Monitoramento remoto",
};

const SYNTHETIC_PATIENTS = [
  { id: "PAC-001", name: "João Carlos Silva", age: 62,
    conditions: ["Hipertensão arterial sistêmica", "Diabetes tipo 2"],
    procedures: [
      { code: "40.01.005-0", name: "Hemograma completo",         date: "2025-09-10", cost: 45 },
      { code: "40.01.010-7", name: "Glicemia de jejum",          date: "2025-09-10", cost: 22 },
      { code: "40.01.005-0", name: "Hemograma completo",         date: "2025-12-18", cost: 45 },
      { code: "40.01.010-7", name: "Glicemia de jejum",          date: "2025-12-18", cost: 22 },
      { code: "40.14.003-1", name: "Ecocardiograma",             date: "2025-10-05", cost: 380 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista",  date: "2026-01-20", cost: 250 },
    ],
  },
  { id: "PAC-002", name: "Maria Aparecida Santos", age: 55,
    conditions: ["Insuficiência cardíaca congestiva", "Hipertensão arterial sistêmica"],
    procedures: [
      { code: "40.14.003-1", name: "Ecocardiograma",             date: "2025-10-12", cost: 380 },
      { code: "40.14.003-1", name: "Ecocardiograma",             date: "2026-01-08", cost: 380 },
      { code: "40.01.039-5", name: "BNP / NT-proBNP",            date: "2025-11-20", cost: 185 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista",  date: "2025-12-05", cost: 250 },
      { code: "03.01.01.003-9", name: "Internação clínica",      date: "2026-02-14", cost: 4200 },
    ],
  },
  { id: "PAC-003", name: "Antônio Pereira Neto", age: 48,
    conditions: ["Diabetes tipo 2", "Obesidade grau II"],
    procedures: [
      { code: "40.01.010-7", name: "Glicemia de jejum",          date: "2025-08-03", cost: 22 },
      { code: "40.01.012-3", name: "Hemoglobina glicada A1c",    date: "2025-08-03", cost: 65 },
      { code: "40.01.010-7", name: "Glicemia de jejum",          date: "2025-10-15", cost: 22 },
      { code: "40.01.012-3", name: "Hemoglobina glicada A1c",    date: "2026-01-10", cost: 65 },
      { code: "04.02.03.015-0", name: "Consulta nutrologista",   date: "2025-09-20", cost: 200 },
    ],
  },
  { id: "PAC-004", name: "Rosa Lima Ferreira", age: 70,
    conditions: ["Doença arterial coronariana", "Hipertensão arterial sistêmica", "Fibrilação atrial"],
    procedures: [
      { code: "40.14.002-3", name: "Eletrocardiograma",          date: "2025-11-01", cost: 95 },
      { code: "40.14.003-1", name: "Ecocardiograma",             date: "2025-11-01", cost: 380 },
      { code: "40.14.002-3", name: "Eletrocardiograma",          date: "2026-01-30", cost: 95 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista",  date: "2025-12-12", cost: 250 },
      { code: "03.01.01.003-9", name: "Internação cardiológica", date: "2026-02-28", cost: 8500 },
    ],
  },
  { id: "PAC-005", name: "Carlos Eduardo Moura", age: 38,
    conditions: ["Hipertensão arterial sistêmica"],
    procedures: [
      { code: "40.01.005-0", name: "Hemograma completo",         date: "2025-07-22", cost: 45 },
      { code: "40.01.010-7", name: "Glicemia de jejum",          date: "2025-07-22", cost: 22 },
      { code: "40.14.002-3", name: "Eletrocardiograma",          date: "2025-09-14", cost: 95 },
      { code: "04.01.01.007-2", name: "Consulta cardiologista",  date: "2025-11-03", cost: 250 },
    ],
  },
];

const PROCEDURE_OPTIONS = [
  { code: "40.01.005-0",    label: "Hemograma completo" },
  { code: "40.01.010-7",    label: "Glicemia de jejum" },
  { code: "40.01.012-3",    label: "Hemoglobina glicada A1c" },
  { code: "40.14.003-1",    label: "Ecocardiograma" },
  { code: "40.14.002-3",    label: "Eletrocardiograma" },
  { code: "40.01.039-5",    label: "BNP / NT-proBNP" },
  { code: "04.01.01.007-2", label: "Consulta cardiologista" },
  { code: "04.02.03.015-0", label: "Consulta nutrologista" },
  { code: "03.01.01.003-9", label: "Internação clínica" },
];

function checkGlosa(patientId, procedureCode, requestedDate) {
  const patient = SYNTHETIC_PATIENTS.find((p) => p.id === patientId);
  if (!patient) return { hasDuplicate: false };
  const reqDate     = new Date(requestedDate);
  const sixMonths   = new Date(reqDate);
  sixMonths.setMonth(sixMonths.getMonth() - 6);
  const duplicates  = patient.procedures.filter((proc) => {
    if (proc.code !== procedureCode) return false;
    const d = new Date(proc.date);
    return d >= sixMonths && d < reqDate;
  });
  if (!duplicates.length) return { hasDuplicate: false };
  const last    = duplicates[duplicates.length - 1];
  const daysDiff = Math.round((reqDate - new Date(last.date)) / 86400000);
  return { hasDuplicate: true, lastDate: last.date, daysSince: daysDiff, procedureName: last.name, estimatedCost: last.cost };
}

function calcGlosaStats() {
  let totalEvitadas = 0, totalEconomia = 0;
  const casos = [];
  for (const patient of SYNTHETIC_PATIENTS) {
    const seen   = {};
    const sorted = [...patient.procedures].sort((a, b) => new Date(a.date) - new Date(b.date));
    for (const proc of sorted) {
      if (seen[proc.code]) {
        const days = Math.round((new Date(proc.date) - new Date(seen[proc.code].date)) / 86400000);
        if (days <= 180) {
          totalEvitadas++; totalEconomia += proc.cost;
          casos.push({ patient: patient.name, procedure: proc.name, date: proc.date, saving: proc.cost, daysDiff: days });
        }
      }
      seen[proc.code] = proc;
    }
  }
  return { totalEvitadas, totalEconomia, casos };
}

// ─── PATIENT VIEW ────────────────────────────────────────────────────────────
function PatientView({ hedera, records, setRecords, consents, setConsents, consentRequests, setConsentRequests, addAudit, toast }) {
  const [minting, setMinting]   = useState(false);
  const [mintType, setMintType] = useState("clinical_history");
  const [granting, setGranting] = useState(null);
  const [grantee, setGrantee]   = useState("");
  const [scope, setScope]       = useState("full");
  const [expiry, setExpiry]     = useState("30");

  const handleMint = async () => {
    setMinting(true);
    try {
      if (hedera.connected) {
        const ethers = await getEthers();
        const cid  = `QmPreVita${Date.now().toString(36)}`;
        const hash = `sha256:${Date.now().toString(16)}`;
        const tx   = await hedera.contract.mintEHR(cid, hash, mintType, { gasLimit: 500000 });
        toast.fire("Transação enviada — aguardando confirmação...");
        const receipt = await tx.wait();
        const ids  = await hedera.readContract.getPatientRecordIds(hedera.account);
        const newId = Number(ids[ids.length - 1]);
        const rec  = await hedera.readContract.records(newId);
        setRecords(prev => [...prev, {
          id: newId, type: rec[4], label: RECORD_TYPE_LABELS[rec[4]] || rec[4],
          date: fmtDate(Number(rec[5])), ipfs: rec[2], active: rec[6],
        }]);
        addAudit({ action: "EHR_MINTED", actor: hedera.account, recordId: newId, detail: `Prontuário #${newId} registrado na Hedera Testnet`, tx: tx.hash, real: true });
        toast.fire(`Prontuário #${newId} registrado na Hedera Testnet`);
      } else {
        await sleep(1000);
        const newId = records.length;
        setRecords(prev => [...prev, {
          id: newId, type: mintType, label: RECORD_TYPE_LABELS[mintType] || mintType,
          date: fmtDate(Date.now()), ipfs: `Qm${Math.random().toString(36).slice(2, 10)}`, active: true,
        }]);
        addAudit({ action: "EHR_MINTED", actor: "demo", recordId: newId, detail: `Prontuário #${newId} registrado (modo demonstração)`, tx: `0x${Math.random().toString(16).slice(2, 14)}`, real: false });
        toast.fire(`Prontuário #${newId} registrado`);
      }
    } catch (e) { toast.fire(e.message?.slice(0, 80) || "Erro ao registrar"); }
    setMinting(false);
  };

  const handleGrant = async (recId) => {
    try {
      if (hedera.connected && grantee.startsWith("0x")) {
        const exp = expiry === "0" ? 0 : Math.floor(Date.now() / 1000) + Number(expiry) * 86400;
        const tx  = await hedera.contract.grantConsent(recId, grantee, exp, scope, { gasLimit: 300000 });
        toast.fire("Autorizando acesso...");
        await tx.wait();
        const nextId     = await hedera.readContract.nextConsentId();
        const consentId  = Number(nextId) - 1;
        setConsents(prev => [...prev, { id: consentId, recordId: recId, grantee, scope, expiresAt: expiry === "0" ? "Sem expiração" : `${expiry} dias`, active: true }]);
        addAudit({ action: "CONSENT_GRANTED", actor: hedera.account, recordId: recId, detail: `Acesso concedido → ${shortAddr(grantee)} (${scope})`, tx: tx.hash, real: true });
        toast.fire(`Acesso autorizado — Consent #${consentId}`);
      } else {
        await sleep(500);
        const target = grantee || "0x0000···mock";
        setConsents(prev => [...prev, { id: consents.length, recordId: recId, grantee: target, scope, expiresAt: expiry === "0" ? "Sem expiração" : `${expiry} dias`, active: true }]);
        addAudit({ action: "CONSENT_GRANTED", actor: "demo", recordId: recId, detail: `Acesso concedido → ${shortAddr(target)} (${scope})`, tx: `0x${Math.random().toString(16).slice(2, 14)}`, real: false });
        toast.fire("Acesso autorizado");
      }
      setGranting(null);
    } catch (e) { toast.fire(e.message?.slice(0, 80) || "Erro"); }
  };

  const handleRevoke = async (consent) => {
    try {
      if (hedera.connected) {
        const tx = await hedera.contract.revokeConsent(consent.id, { gasLimit: 200000 });
        toast.fire("Revogando acesso...");
        await tx.wait();
        addAudit({ action: "CONSENT_REVOKED", actor: hedera.account, recordId: consent.recordId, detail: `Acesso revogado — Prontuário #${consent.id}`, tx: tx.hash, real: true });
        toast.fire("Acesso revogado na blockchain");
      } else {
        addAudit({ action: "CONSENT_REVOKED", actor: "demo", recordId: consent.recordId, detail: `Acesso revogado — ID #${consent.id}`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
        toast.fire("Acesso revogado");
      }
      setConsents(prev => prev.map(c => c.id === consent.id ? { ...c, active: false } : c));
    } catch (e) { toast.fire(e.message?.slice(0, 80) || "Erro"); }
  };

  const handleApproveRequest = (req) => {
    setConsentRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: "approved" } : r));
    setConsents(prev => [...prev, { id: Date.now(), recordId: req.recordId, grantee: req.requesterAddr, scope: req.scope, expiresAt: `${req.days} dias`, active: true }]);
    addAudit({ action: "CONSENT_GRANTED", actor: "paciente", recordId: req.recordId, detail: `Acesso autorizado conforme LGPD — ${req.requesterName}`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
    toast.fire("Acesso autorizado conforme LGPD");
  };

  const handleRejectRequest = (req) => {
    setConsentRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: "rejected" } : r));
    toast.fire("Solicitação de acesso recusada");
  };

  const pending = consentRequests.filter(r => r.status === "pending");

  return (
    <div>
      {/* Pending LGPD requests */}
      {pending.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ ...S.sectionHead, color: C.amber, display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
            <span style={S.walletDot(false)} />
            {pending.length} solicitação{pending.length > 1 ? "ões" : ""} de acesso pendente{pending.length > 1 ? "s" : ""}
          </div>
          {pending.map(req => (
            <div key={req.id} style={S.notifCard}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                <div style={{ ...S.recIcon(C.amber), width: 36, height: 36 }}>{Ico.bell(15)}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: C.text }}>{req.requesterName} solicita acesso</div>
                  <div style={{ fontSize: 11, color: C.textSub, marginTop: 3, fontFamily: mono }}>
                    Escopo: {req.scope} · Período: {req.period} · Validade: {req.days} dias
                  </div>
                  <div style={{ fontSize: 10, color: C.textMuted, marginTop: 3, fontFamily: mono }}>Prontuário #{req.recordId} · {req.requestedAt}</div>
                </div>
                <div style={{ display: "flex", gap: 7, flexShrink: 0 }}>
                  <button style={S.btnApprove} onClick={() => handleApproveRequest(req)}>{Ico.check(11)} Autorizar</button>
                  <button style={S.btnReject}  onClick={() => handleRejectRequest(req)}>{Ico.x(11)} Recusar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stats */}
      <div style={S.statGrid}>
        {[
          [records.length,                           "Prontuários",    C.green],
          [consents.filter(c => c.active).length,    "Acessos ativos", C.teal],
          ["R$ 0",                                   "Receita dados",  C.amber],
        ].map(([val, label, color], i) => (
          <div key={i} style={S.statCard}>
            <div style={S.statVal(color)}>{val}</div>
            <div style={S.statLabel}>{label}</div>
            <div style={S.statBar(color)} />
          </div>
        ))}
      </div>

      {/* Records header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={S.sectionHead}>Prontuários</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select style={{ ...S.select, width: "auto", minWidth: 200, fontSize: 12 }} value={mintType} onChange={e => setMintType(e.target.value)}>
            <optgroup label="Identificação">
              <option value="demographics">Dados de identificação</option>
              <option value="family_history">Histórico familiar</option>
            </optgroup>
            <optgroup label="Histórico">
              <option value="clinical_history">Histórico clínico</option>
              <option value="allergies">Alergias e reações adversas</option>
              <option value="medications">Medicamentos e prescrições</option>
              <option value="vaccines">Histórico vacinal</option>
            </optgroup>
            <optgroup label="Exames">
              <option value="lab_results">Exames laboratoriais</option>
              <option value="imaging">Exames de imagem</option>
            </optgroup>
            <optgroup label="Diagnóstico">
              <option value="diagnoses">Diagnósticos</option>
              <option value="procedures">Procedimentos</option>
              <option value="clinical_notes">Notas de evolução</option>
              <option value="hospitalization">Internação</option>
              <option value="treatment_plan">Plano de tratamento</option>
            </optgroup>
            <optgroup label="Dados sensíveis">
              <option value="sensitive_mental">Saúde mental</option>
              <option value="sensitive_genetic">Dados genéticos</option>
            </optgroup>
            <optgroup label="Outros">
              <option value="advance_directives">Diretivas antecipadas</option>
              <option value="remote_monitoring">Monitoramento remoto</option>
            </optgroup>
          </select>
          <button style={S.btnPrimary} onClick={handleMint} disabled={minting}>
            {Ico.plus(14)} {minting ? "Registrando..." : "Registrar prontuário"}
          </button>
        </div>
      </div>

      {/* Record list */}
      {records.length === 0 && (
        <div style={{ ...S.card, ...S.emptyState }}>
          Nenhum prontuário registrado.<br />
          <span style={{ fontSize: 11 }}>Selecione um tipo e clique em "Registrar prontuário".</span>
        </div>
      )}
      {records.map((r) => (
        <div key={r.id} style={S.card}>
          <div style={S.recRow}>
            <div style={S.recIcon(C.green)}>{Ico.file(16)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={S.recTitle}>{r.label}</div>
              <div style={S.recMeta}>{r.date} · {r.ipfs}</div>
              <div style={{ marginTop: 5, display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span style={{ ...S.txHash }}>#{r.id} · PVEHR</span>
              </div>
            </div>
            <button style={S.btnGhost(C.teal)} onClick={() => setGranting(granting === r.id ? null : r.id)}>
              {granting === r.id ? <>{Ico.x(12)} Cancelar</> : <>{Ico.unlock(13)} Autorizar acesso</>}
            </button>
          </div>

          {/* Grant form */}
          {granting === r.id && (
            <div style={{ paddingTop: 16, marginTop: 14, borderTop: `1px solid ${C.border}`, display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 8, alignItems: "end" }}>
              <div>
                <label style={S.fieldLabel}>Endereço do destinatário</label>
                <input style={S.input} placeholder="0x..." value={grantee} onChange={e => setGrantee(e.target.value)} />
              </div>
              <div>
                <label style={S.fieldLabel}>Escopo</label>
                <select style={S.select} value={scope} onChange={e => setScope(e.target.value)}>
                  <option value="full">Completo</option>
                  <option value="anonymized">Anonimizado</option>
                  <option value="partial">Parcial (6 meses)</option>
                </select>
              </div>
              <div>
                <label style={S.fieldLabel}>Validade</label>
                <select style={S.select} value={expiry} onChange={e => setExpiry(e.target.value)}>
                  <option value="30">30 dias</option>
                  <option value="90">90 dias</option>
                  <option value="365">1 ano</option>
                  <option value="0">Sem expiração</option>
                </select>
              </div>
              <button style={{ ...S.btnPrimary, alignSelf: "end" }} onClick={() => handleGrant(r.id)}>
                {Ico.check(13)} Confirmar
              </button>
            </div>
          )}

          {/* Consents list */}
          {consents.filter(c => c.recordId === r.id).length > 0 && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
              <div style={{ ...S.sectionHead, marginBottom: 8 }}>Acessos autorizados</div>
              {consents.filter(c => c.recordId === r.id).map((c, ci) => (
                <div key={ci} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${C.border}` }}>
                  <span style={S.consentPill(c.active)}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: "currentColor", display: "inline-block" }} />
                    {shortAddr(c.grantee)}
                  </span>
                  <span style={{ fontSize: 11, color: C.textSub, fontFamily: mono }}>{c.scope} · {c.expiresAt}</span>
                  <span style={{ flex: 1 }} />
                  {c.active
                    ? <button style={S.btnDanger} onClick={() => handleRevoke(c)}>{Ico.lock(11)} Revogar</button>
                    : <span style={{ fontSize: 10, color: C.textMuted, fontFamily: mono }}>REVOGADO</span>
                  }
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── DOCTOR VIEW ─────────────────────────────────────────────────────────────
function DoctorView({ hedera, records, consents, addAudit, toast }) {
  const [viewing, setViewing]       = useState(null);
  const [glosaPatient, setGlosaPatient] = useState("PAC-001");
  const [glosaCode, setGlosaCode]   = useState("40.01.005-0");
  const [glosaDate, setGlosaDate]   = useState(new Date().toISOString().slice(0, 10));
  const [glosaResult, setGlosaResult] = useState(null);
  const active = consents.filter(c => c.active);

  const handleCheck = () => {
    const result  = checkGlosa(glosaPatient, glosaCode, glosaDate);
    setGlosaResult(result);
    const patient = SYNTHETIC_PATIENTS.find(p => p.id === glosaPatient);
    const proc    = PROCEDURE_OPTIONS.find(p => p.code === glosaCode);
    if (result.hasDuplicate) {
      addAudit({ action: "GLOSA_PREVENTED", actor: hedera.connected ? hedera.account : "medico", recordId: 0, detail: `Glosa evitada — ${patient?.name}: ${proc?.label} (${result.daysSince} dias desde último) · Economia: R$ ${result.estimatedCost}`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
      toast.fire("Procedimento duplicado detectado — glosa evitada");
    } else {
      addAudit({ action: "PROCEDURE_APPROVED", actor: hedera.connected ? hedera.account : "medico", recordId: 0, detail: `Procedimento aprovado — ${patient?.name}: ${proc?.label}`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
      toast.fire("Procedimento aprovado — sem duplicidade nos últimos 6 meses");
    }
  };

  const selectedPatient = SYNTHETIC_PATIENTS.find(x => x.id === glosaPatient);

  return (
    <div>
      {/* Glosa prevention panel */}
      <div style={{ ...S.card, borderColor: `${C.amber}30`, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <span style={{ color: C.amber }}>{Ico.shield(16)}</span>
          <span style={{ fontFamily: fontHead, fontWeight: 700, fontSize: 14, color: C.text, letterSpacing: "-0.02em" }}>
            Verificação de Procedimento — Prevenção de Glosa
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={S.fieldLabel}>Paciente</label>
            <select style={S.select} value={glosaPatient} onChange={e => { setGlosaPatient(e.target.value); setGlosaResult(null); }}>
              {SYNTHETIC_PATIENTS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label style={S.fieldLabel}>Procedimento (TUSS)</label>
            <select style={S.select} value={glosaCode} onChange={e => { setGlosaCode(e.target.value); setGlosaResult(null); }}>
              {PROCEDURE_OPTIONS.map(p => <option key={p.code} value={p.code}>{p.code} · {p.label}</option>)}
            </select>
          </div>
          <div>
            <label style={S.fieldLabel}>Data da solicitação</label>
            <input type="date" style={S.input} value={glosaDate} onChange={e => { setGlosaDate(e.target.value); setGlosaResult(null); }} />
          </div>
        </div>

        {selectedPatient && (
          <div style={{ padding: "9px 13px", background: C.bgAlt, borderRadius: 8, border: `1px solid ${C.border}`, marginBottom: 12, fontSize: 12 }}>
            <span style={{ color: C.text, fontWeight: 600 }}>{selectedPatient.name}</span>
            <span style={{ color: C.textSub, marginLeft: 8 }}>{selectedPatient.age} anos · {selectedPatient.conditions.join(" · ")}</span>
          </div>
        )}

        <button style={{ ...S.btnSecondary, gap: 7 }} onClick={handleCheck}>
          {Ico.search(14)} Consultar histórico
        </button>

        {glosaResult && (
          glosaResult.hasDuplicate ? (
            <div style={S.resultPanel("danger")}>
              <div style={S.resultTitle(C.red)}>Procedimento duplicado — glosa identificada</div>
              <div style={S.resultBody}>
                Realizado em <strong style={{ color: C.text }}>{new Date(glosaResult.lastDate).toLocaleDateString("pt-BR")}</strong> ({glosaResult.daysSince} dias atrás).
                Intervalo mínimo exigido: 180 dias.
              </div>
              <div style={{ marginTop: 14, padding: "10px 14px", background: `${C.red}0A`, borderRadius: 8, border: `1px solid ${C.red}20`, display: "flex", alignItems: "center", gap: 14 }}>
                <div>
                  <div style={{ fontSize: 10, color: C.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: mono }}>Economia estimada</div>
                  <div style={{ fontFamily: fontHead, fontWeight: 700, fontSize: 24, color: C.red, letterSpacing: "-0.04em" }}>
                    R$ {glosaResult.estimatedCost.toFixed(2)}
                  </div>
                </div>
                <div style={{ flex: 1, height: 1, background: `${C.red}20` }} />
                <span style={{ ...S.badgeMock, background: `${C.red}14`, color: C.red, border: `1px solid ${C.red}30` }}>
                  Evento registrado no HCS · {HCS_TOPIC}
                </span>
              </div>
            </div>
          ) : (
            <div style={S.resultPanel("success")}>
              <div style={S.resultTitle(C.green)}>Procedimento aprovado</div>
              <div style={S.resultBody}>
                Nenhuma ocorrência nos últimos 6 meses. Dentro das diretrizes ANS / RN 465/2021.
              </div>
              <div style={{ marginTop: 10 }}>
                <span style={S.badgeOnChain}>Evento registrado no HCS · {HCS_TOPIC}</span>
              </div>
            </div>
          )
        )}
      </div>

      {/* Stats */}
      <div style={S.statGrid}>
        <div style={S.statCard}>
          <div style={S.statVal(C.teal)}>{active.length}</div>
          <div style={S.statLabel}>Prontuários acessíveis</div>
          <div style={S.statBar(C.teal)} />
        </div>
        <div style={S.statCard}>
          <div style={S.statVal(C.amber)}>{viewing !== null ? 1 : 0}</div>
          <div style={S.statLabel}>Visualizando agora</div>
          <div style={S.statBar(C.amber)} />
        </div>
      </div>

      {/* Accessible records */}
      <div style={S.sectionHead}>Prontuários com acesso autorizado</div>
      {active.length === 0 && (
        <div style={{ ...S.card, ...S.emptyState }}>
          Nenhum prontuário disponível.<br />
          <span style={{ fontSize: 11 }}>O paciente precisa autorizar acesso na aba Paciente.</span>
        </div>
      )}
      {active.map((c, i) => {
        const rec = records.find(r => r.id === c.recordId);
        if (!rec) return null;
        const isOpen = viewing === c.recordId;
        return (
          <div key={i} style={S.card}>
            <div style={S.recRow}>
              <div style={S.recIcon(C.teal)}>{Ico.file(16)}</div>
              <div style={{ flex: 1 }}>
                <div style={S.recTitle}>{rec.label}</div>
                <div style={S.recMeta}>
                  {shortAddr(c.grantee)} · Escopo: {c.scope}
                </div>
              </div>
              <button style={S.btnGhost(C.teal)} onClick={() => {
                setViewing(isOpen ? null : c.recordId);
                if (!isOpen) {
                  addAudit({ action: "RECORD_ACCESSED", actor: "medico", recordId: c.recordId, detail: `Prontuário visualizado (${c.scope})`, tx: `0x${Math.random().toString(16).slice(2, 14)}`, real: false });
                  toast.fire("Acesso registrado na trilha de auditoria");
                }
              }}>
                {isOpen ? <>{Ico.x(12)} Fechar</> : <>{Ico.eye(13)} Acessar</>}
              </button>
            </div>
            {isOpen && (
              <div style={{ marginTop: 16, padding: "16px 18px", borderRadius: 10, background: C.bgAlt, border: `1px solid ${C.border}` }}>
                {[
                  ["Tipo de registro", RECORD_TYPE_LABELS[rec.type] || rec.type],
                  ["Data",             rec.date],
                  ["IPFS CID",         rec.ipfs],
                  ["NFT Serial",       `#${rec.id}`],
                  ["Hash de verificação", `sha256:${Math.random().toString(36).slice(2, 18)}`],
                ].map(([k, v], j) => (
                  <div key={j} style={{ ...S.infoRow, borderBottomColor: j === 4 ? "transparent" : C.border }}>
                    <span style={S.infoKey}>{k}</span>
                    <span style={{ ...S.infoVal, fontFamily: (k.includes("CID") || k.includes("Hash")) ? mono : font, fontSize: k.includes("Hash") ? 11 : 13 }}>{v}</span>
                  </div>
                ))}
                <div style={{ marginTop: 12 }}>
                  <span style={S.badgeOnChain}>{Ico.hash(9)} Acesso registrado · HCS Topic {HCS_TOPIC}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── OPERADORA VIEW ───────────────────────────────────────────────────────────
function OperadoraView({ hedera, records, consents, consentRequests, setConsentRequests, addAudit, toast }) {
  const [reqRecordId, setReqRecordId] = useState("");
  const [reqScope, setReqScope]       = useState("Período selecionado");
  const [reqPeriod, setReqPeriod]     = useState("Últimos 12 meses");
  const [reqDays, setReqDays]         = useState("90");
  const glosaStats = calcGlosaStats();

  const handleRequest = () => {
    const recId = Number(reqRecordId);
    if (isNaN(recId) || !records.find(r => r.id === recId)) {
      toast.fire("Prontuário não encontrado");
      return;
    }
    const newReq = {
      id: `REQ-${Date.now()}`, recordId: recId,
      requesterName: "Operadora Saúde Total",
      requesterAddr: hedera.connected ? hedera.account : "0xOper···demo",
      scope: reqScope, period: reqPeriod, days: reqDays,
      requestedAt: new Date().toLocaleTimeString("pt-BR"), status: "pending",
    };
    setConsentRequests(prev => [...prev, newReq]);
    addAudit({ action: "ACCESS_REQUESTED", actor: hedera.connected ? hedera.account : "operadora", recordId: recId, detail: `Solicitação LGPD — ${reqScope}, ${reqDays} dias`, tx: "0x" + Math.random().toString(16).slice(2, 14), real: false });
    toast.fire("Solicitação enviada ao paciente para aprovação LGPD");
  };

  return (
    <div>
      {/* KPI stats */}
      <div style={S.statGrid}>
        <div style={S.statCard}>
          <div style={S.statVal(C.green)}>{glosaStats.totalEvitadas}</div>
          <div style={S.statLabel}>Glosas evitadas</div>
          <div style={S.statBar(C.green)} />
        </div>
        <div style={S.statCard}>
          <div style={S.statVal(C.teal)}>R$ {glosaStats.totalEconomia.toLocaleString("pt-BR")}</div>
          <div style={S.statLabel}>Economia estimada</div>
          <div style={S.statBar(C.teal)} />
        </div>
        <div style={S.statCard}>
          <div style={S.statVal(C.amber)}>LGPD</div>
          <div style={S.statLabel}>Compliance ativo</div>
          <div style={S.statBar(C.amber)} />
        </div>
      </div>

      {/* Glosa cases table */}
      <div style={S.sectionHead}>Glosas identificadas no período</div>
      {glosaStats.casos.map((caso, i) => (
        <div key={i} style={S.cardAccent(C.green)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, letterSpacing: "-0.02em", color: C.text }}>{caso.procedure}</div>
              <div style={{ fontSize: 12, color: C.textSub, marginTop: 3, fontFamily: mono }}>
                {caso.patient} · Intervalo: {caso.daysDiff} dias
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: fontHead, fontWeight: 700, fontSize: 18, color: C.green, letterSpacing: "-0.03em" }}>
                R$ {caso.saving}
              </div>
              <div style={{ fontSize: 10, color: C.textMuted, fontFamily: mono, marginTop: 2 }}>
                {new Date(caso.date).toLocaleDateString("pt-BR")}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 10 }}>
            <span style={S.badgeOnChain}>Registrado no HCS · Trilha imutável</span>
          </div>
        </div>
      ))}

      <div style={S.divider} />

      {/* Access request */}
      <div style={S.sectionHead}>Solicitar acesso a prontuário — LGPD</div>
      <div style={S.card}>
        <div style={{ fontSize: 12, color: C.textSub, marginBottom: 16 }}>
          O paciente receberá notificação e deverá aprovar com escopo e prazo definidos conforme Art. 11 da LGPD.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 16 }}>
          <div>
            <label style={S.fieldLabel}>ID do prontuário</label>
            <input style={S.input} placeholder="ex: 0" value={reqRecordId} onChange={e => setReqRecordId(e.target.value)} />
          </div>
          <div>
            <label style={S.fieldLabel}>Escopo</label>
            <select style={S.select} value={reqScope} onChange={e => setReqScope(e.target.value)}>
              <option>Período selecionado</option>
              <option>Dados completos</option>
              <option>Dados anonimizados</option>
            </select>
          </div>
          <div>
            <label style={S.fieldLabel}>Período</label>
            <select style={S.select} value={reqPeriod} onChange={e => setReqPeriod(e.target.value)}>
              <option>Últimos 6 meses</option>
              <option>Últimos 12 meses</option>
              <option>Últimos 24 meses</option>
              <option>Histórico completo</option>
            </select>
          </div>
          <div>
            <label style={S.fieldLabel}>Validade do acesso</label>
            <select style={S.select} value={reqDays} onChange={e => setReqDays(e.target.value)}>
              <option value="30">30 dias</option>
              <option value="90">90 dias</option>
              <option value="180">180 dias</option>
            </select>
          </div>
        </div>
        <button style={S.btnPrimary} onClick={handleRequest}>
          {Ico.send(13)} Enviar solicitação
        </button>
      </div>

      {/* Request status */}
      {consentRequests.length > 0 && (
        <>
          <div style={{ ...S.sectionHead, marginTop: 16 }}>Status das solicitações</div>
          {[...consentRequests].reverse().map(req => {
            const colors = { approved: C.green, rejected: C.red, pending: C.amber };
            const labels = { approved: "Aprovado", rejected: "Recusado", pending: "Aguardando" };
            return (
              <div key={req.id} style={{ ...S.card, display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ ...S.timelineDot(colors[req.status] || C.amber) }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>Prontuário #{req.recordId} — {req.scope}</div>
                  <div style={{ fontSize: 11, color: C.textSub, fontFamily: mono, marginTop: 2 }}>
                    {req.period} · {req.days} dias · {req.requestedAt}
                  </div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: colors[req.status] || C.amber, fontFamily: mono }}>
                  {labels[req.status] || "Pendente"}
                </span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// ─── AUDIT VIEW ───────────────────────────────────────────────────────────────
function AuditView({ audit }) {
  const EVENT_COLORS = {
    EHR_MINTED:       C.navy,
    CONSENT_GRANTED:  C.teal,
    CONSENT_REVOKED:  C.red,
    RECORD_ACCESSED:  C.amber,
    DATA_PURCHASED:   C.amber,
    GLOSA_PREVENTED:  C.green,
    PROCEDURE_APPROVED: C.green,
    ACCESS_REQUESTED: C.amber,
  };
  const EVENT_LABELS = {
    EHR_MINTED:       "Prontuário registrado",
    CONSENT_GRANTED:  "Acesso autorizado",
    CONSENT_REVOKED:  "Acesso revogado",
    RECORD_ACCESSED:  "Prontuário acessado",
    DATA_PURCHASED:   "Dados adquiridos",
    GLOSA_PREVENTED:  "Glosa evitada",
    PROCEDURE_APPROVED: "Procedimento aprovado",
    ACCESS_REQUESTED: "Acesso solicitado",
  };

  const exportCSV = () => {
    const header = "Timestamp,Evento,Ator,Prontuário,Detalhe,Tx Hash,On-Chain\n";
    const rows   = [...audit].reverse().map(a =>
      `"${a.time}","${EVENT_LABELS[a.action] || a.action}","${a.actor}","${a.recordId}","${(a.detail || "").replace(/"/g, "'")}","${a.tx || ""}","${a.real ? "SIM" : "NÃO"}"`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href  = url;
    link.download = `previta-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const glosas = audit.filter(a => a.action === "GLOSA_PREVENTED").length;

  return (
    <div>
      <div style={S.statGrid}>
        <div style={S.statCard}>
          <div style={S.statVal(C.teal)}>{audit.length}</div>
          <div style={S.statLabel}>Eventos registrados</div>
          <div style={S.statBar(C.teal)} />
        </div>
        <div style={S.statCard}>
          <div style={S.statVal(C.green)}>{glosas}</div>
          <div style={S.statLabel}>Glosas evitadas</div>
          <div style={S.statBar(C.green)} />
        </div>
        <div style={S.statCard}>
          <div style={{ ...S.statVal(C.amber), fontSize: 16, paddingTop: 6 }}>Imutável</div>
          <div style={S.statLabel}>Trilha de auditoria</div>
          <div style={S.statBar(C.amber)} />
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={S.sectionHead}>HCS Topic — Trilha de auditoria</div>
          <a href={`https://hashscan.io/testnet/topic/${HCS_TOPIC}`} target="_blank" rel="noopener noreferrer"
            style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontFamily: mono, color: C.green, textDecoration: "none" }}>
            {HCS_TOPIC} {Ico.external(10)}
          </a>
        </div>
        <button style={S.btnGhost(C.textSub)} onClick={exportCSV} disabled={audit.length === 0}>
          {Ico.download(13)} Exportar CSV
        </button>
      </div>

      <div style={S.card}>
        {audit.length === 0 && (
          <div style={S.emptyState}>
            Nenhum evento registrado.<br />
            <span style={{ fontSize: 11 }}>Interaja nas outras abas para gerar eventos.</span>
          </div>
        )}
        {[...audit].reverse().map((a, i) => {
          const color = EVENT_COLORS[a.action] || C.textMuted;
          return (
            <div key={i} style={{ ...S.timelineEvent, borderBottomColor: i === audit.length - 1 ? "transparent" : C.border }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 2 }}>
                <div style={S.timelineDot(color)} />
                {i < audit.length - 1 && <div style={{ width: 1, flex: 1, minHeight: 20, background: C.border, marginTop: 6 }} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 3 }}>
                  <span style={{
                    fontSize: 10, padding: "2px 8px", borderRadius: 4, fontWeight: 600,
                    fontFamily: mono, letterSpacing: "0.04em", textTransform: "uppercase",
                    background: `${color}14`, color, border: `1px solid ${color}30`,
                  }}>
                    {EVENT_LABELS[a.action] || a.action}
                  </span>
                  {a.real && <span style={S.badgeOnChain}>On-chain</span>}
                  <span style={{ fontSize: 10, color: C.textMuted, fontFamily: mono, marginLeft: "auto" }}>{a.time}</span>
                </div>
                <div style={{ fontSize: 12, color: C.textSub, marginBottom: 5, lineHeight: 1.5 }}>{a.detail}</div>
                {a.tx && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={S.txHash}>
                      {a.tx.slice(0, 24)}···
                    </span>
                    {a.real && (
                      <a href={`https://hashscan.io/testnet/transaction/${a.tx}`} target="_blank" rel="noopener noreferrer"
                        style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10, color: C.green, textDecoration: "none" }}>
                        HashScan {Ico.external(10)}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
function PreVitaMVP() {
  const [tab, setTab]                           = useState(0);
  const [showVideo, setShowVideo]               = useState(true);
  const [demoMode, setDemoMode]                 = useState(false);
  const [records, setRecords]                   = useState([]);
  const [consents, setConsents]                 = useState([]);
  const [consentRequests, setConsentRequests]   = useState([]);
  const [audit, setAudit]                       = useState([]);
  const toast  = useToast();
  const hedera = useHedera();

  const addAudit = useCallback((entry) => {
    setAudit(a => [...a, { ...entry, time: new Date().toLocaleTimeString("pt-BR") }]);
  }, []);

  const handleConnect = async () => {
    try {
      await hedera.connect();
      toast.fire(`Conectado: ${shortAddr(hedera.account)}`);
      try {
        const ids = await hedera.readContract.getPatientRecordIds(hedera.account);
        if (ids.length > 0) {
          const real = [];
          for (const id of ids) {
            const r = await hedera.readContract.records(id);
            real.push({ id: Number(r[0]), type: r[4], label: RECORD_TYPE_LABELS[r[4]] || r[4], date: fmtDate(Number(r[5])), ipfs: r[2], active: r[6] });
          }
          setRecords(real);
        }
      } catch (_) {}
    } catch (e) { toast.fire(e.message); }
  };

  const TABS = [
    { label: "Paciente",   icon: Ico.user     },
    { label: "Médico",     icon: Ico.shield   },
    { label: "Operadora",  icon: Ico.building },
    { label: "Auditoria",  icon: Ico.activity },
  ];

  // ── Landing ──────────────────────────────────────────────────────────────
  if (!hedera.connected && !demoMode) {
    return (
      <div style={S.landing}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Mono:wght@400;500&display=swap');
          @keyframes pv-fade { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-track { background: ${C.bg}; } ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
          input:focus, select:focus { border-color: ${C.teal} !important; box-shadow: 0 0 0 3px ${C.teal}18; }
          button:disabled { opacity: 0.45; cursor: not-allowed; }
        `}</style>

        {/* Grid pattern bg */}
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage: `linear-gradient(${C.border} 1px, transparent 1px), linear-gradient(90deg, ${C.border} 1px, transparent 1px)`,
          backgroundSize: "64px 64px", opacity: 0.3,
        }} />
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 80% 60% at 50% 50%, ${C.navy}22, transparent)`, pointerEvents: "none" }} />

        {/* Intro video */}
        {showVideo ? (
          <div style={{ position: "absolute", inset: 0, zIndex: 10 }}>
            <video autoPlay muted playsInline onEnded={() => setShowVideo(false)} onClick={() => setShowVideo(false)}
              style={{ width: "100%", height: "100%", objectFit: "contain", background: C.bg, cursor: "pointer" }}>
              <source src="/Videoabertura.mp4" type="video/mp4" />
            </video>
            <button onClick={() => setShowVideo(false)} style={{
              position: "absolute", bottom: 36, left: "50%", transform: "translateX(-50%)",
              background: `${C.surfaceEl}CC`, border: `1px solid ${C.border}`,
              color: C.textMuted, padding: "7px 20px", borderRadius: 8,
              fontSize: 11, fontFamily: font, cursor: "pointer", letterSpacing: "0.04em",
            }}>
              Pular introdução
            </button>
          </div>
        ) : (
          <div style={S.landingContent}>
            <img src="/logo.jpg" alt="PreVita" style={{ width: 80, height: 80, objectFit: "contain", borderRadius: 16, border: `1px solid ${C.border}` }} />

            <h1 style={S.landingH1}>
              Compliance regulatório para saúde suplementar
            </h1>
            <p style={S.landingSub}>
              Registro tamper-proof de autorizações. Prevenção automatizada de glosa.
              Trilha de auditoria criptograficamente verificável para a ANS.
            </p>

            {/* Feature chips */}
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 32 }}>
              {["Prevenção de glosa", "RN 623/2024", "LGPD", "HCS auditável"].map(t => (
                <span key={t} style={{
                  fontSize: 11, padding: "5px 12px", borderRadius: 6, fontFamily: mono,
                  background: C.surfaceHi, border: `1px solid ${C.border}`, color: C.textSub,
                  letterSpacing: "0.02em",
                }}>
                  {t}
                </span>
              ))}
            </div>

            {/* CTAs */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
              <button onClick={handleConnect} disabled={hedera.loading}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 9,
                  padding: "13px 32px", borderRadius: 10, border: "none",
                  background: C.green, color: C.greenDim, fontSize: 14, fontWeight: 600,
                  fontFamily: font, cursor: "pointer", letterSpacing: "-0.01em",
                  boxShadow: `0 4px 24px ${C.green}30`, transition: "all 0.2s",
                }}
                onMouseOver={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 8px 32px ${C.green}40`; }}
                onMouseOut={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = `0 4px 24px ${C.green}30`; }}
              >
                {Ico.wallet(16)} {hedera.loading ? "Conectando..." : "Conectar carteira"}
              </button>

              <button onClick={() => { setDemoMode(true); setRecords(DEMO_RECORDS); }}
                style={{
                  background: "transparent", border: `1px solid ${C.border}`,
                  color: C.textMuted, padding: "10px 28px", borderRadius: 9,
                  fontSize: 12, fontFamily: font, cursor: "pointer", transition: "all 0.2s",
                  letterSpacing: "-0.01em",
                }}
                onMouseOver={e => { e.currentTarget.style.borderColor = C.borderHi; e.currentTarget.style.color = C.textSub; }}
                onMouseOut={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.textMuted; }}
              >
                Explorar sem carteira
              </button>
            </div>

            <div style={{ marginTop: 36, fontSize: 10, color: C.textMuted, fontFamily: mono, letterSpacing: "0.04em" }}>
              Hedera Testnet · Contrato {CONTRACT_ADDRESS.slice(0, 10)}···
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Dashboard shell ───────────────────────────────────────────────────────
  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Mono:wght@400;500&display=swap');
        @keyframes pv-fade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-track { background: ${C.bg}; } ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
        input:focus, select:focus { border-color: ${C.teal} !important; box-shadow: 0 0 0 3px ${C.teal}18; }
        button:disabled { opacity: 0.45; cursor: not-allowed; }
        a:hover { opacity: 0.8; }
      `}</style>

      {/* Demo banner */}
      {(!hedera.connected || demoMode) && (
        <div style={S.demoBanner}>
          <span style={{ ...S.timelineDot(C.amber), marginTop: 0 }} />
          AMBIENTE DE DEMONSTRAÇÃO · Hedera Testnet · Dados sintéticos
        </div>
      )}

      {/* Top bar */}
      <div style={S.topBar}>
        <div style={S.topBarInner}>
          <div style={S.logoRow}>
            <div style={S.logoMark}>
              <img src="/logo.jpg" alt="" style={{ width: 20, height: 20, objectFit: "contain", borderRadius: 4 }} />
            </div>
            <span style={S.logoText}>PreVita</span>
            <span style={S.envBadge}>Testnet</span>
          </div>

          <button style={S.walletBtn(hedera.connected)} onClick={handleConnect} disabled={hedera.loading}>
            <span style={S.walletDot(hedera.connected)} />
            {hedera.loading ? "Conectando..." : hedera.connected ? shortAddr(hedera.account) : "Conectar carteira"}
            {Ico.wallet(13)}
          </button>
        </div>
      </div>

      <div style={S.inner}>
        {/* Nav tabs */}
        <div style={S.navWrap}>
          <div style={S.navList}>
            {TABS.map((t, i) => (
              <button key={i} style={S.navTab(tab === i)} onClick={() => setTab(i)}>
                <span style={{ opacity: tab === i ? 1 : 0.6 }}>{t.icon(14)}</span>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* View content */}
        <div style={{ animation: "pv-fade 0.3s ease both" }} key={tab}>
          {tab === 0 && (
            <>
              <div style={S.viewTitle}>Portal do Paciente</div>
              <div style={S.viewSub}>Gerencie seus prontuários e autorize acessos com registro on-chain.</div>
              <PatientView hedera={hedera} records={records} setRecords={setRecords} consents={consents} setConsents={setConsents} consentRequests={consentRequests} setConsentRequests={setConsentRequests} addAudit={addAudit} toast={toast} />
            </>
          )}
          {tab === 1 && (
            <>
              <div style={S.viewTitle}>Portal do Médico</div>
              <div style={S.viewSub}>Verifique histórico de procedimentos e acesse prontuários autorizados.</div>
              <DoctorView hedera={hedera} records={records} consents={consents} addAudit={addAudit} toast={toast} />
            </>
          )}
          {tab === 2 && (
            <>
              <div style={S.viewTitle}>Portal da Operadora</div>
              <div style={S.viewSub}>Monitore glosas, economia e solicite acesso conforme LGPD.</div>
              <OperadoraView hedera={hedera} records={records} consents={consents} consentRequests={consentRequests} setConsentRequests={setConsentRequests} addAudit={addAudit} toast={toast} />
            </>
          )}
          {tab === 3 && (
            <>
              <div style={S.viewTitle}>Trilha de auditoria</div>
              <div style={S.viewSub}>Registro imutável de todos os eventos no HCS Topic {HCS_TOPIC}.</div>
              <AuditView audit={audit} />
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 48, paddingTop: 20, borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div style={{ fontSize: 10, color: C.textMuted, fontFamily: mono }}>
            PreVita · CNPJ 66.682.737/0001-40 · contato@previtasaude.com.br
          </div>
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <a href={`https://hashscan.io/testnet/contract/${CONTRACT_ADDRESS}`} target="_blank" rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontFamily: mono, color: C.textMuted, textDecoration: "none" }}>
              Contrato {Ico.external(9)}
            </a>
            <a href={`https://hashscan.io/testnet/topic/${HCS_TOPIC}`} target="_blank" rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontFamily: mono, color: C.textMuted, textDecoration: "none" }}>
              HCS Topic {Ico.external(9)}
            </a>
            <span style={{ fontSize: 9, padding: "2px 8px", borderRadius: 4, background: C.surfaceHi, border: `1px solid ${C.border}`, color: C.textMuted, fontFamily: mono, letterSpacing: "0.04em" }}>
              Documento público
            </span>
          </div>
        </div>
      </div>

      <div style={S.toast(toast.show)}>{toast.msg}</div>

      {/* Infraestrutura de tracking — sem UI visível */}
      <CookieConsent />
      <HubSpotTracking />
      <LinkedInInsight />
    </div>
  );
}

// Componente raiz com Sentry ErrorBoundary
const PreVitaMVPWithBoundary = () => (
  <Sentry.ErrorBoundary fallback={<ErrorPage />}>
    <PreVitaMVP />
  </Sentry.ErrorBoundary>
);

export { PreVitaMVPWithBoundary as default };
