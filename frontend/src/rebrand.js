const fs = require('fs');
const path = process.argv[2] || '/Users/luisgustavoandradefraga/Documents/TokenHealth/Hedera/previta-mvp/frontend/src/App.jsx';
let code = fs.readFileSync(path, 'utf8');

// ═══════════════════════════════════════════════════════════════
// 1. REPLACE COLOR PALETTE
// ═══════════════════════════════════════════════════════════════

// Old colors → New PreVita palette
const colorReplacements = {
  // Backgrounds
  'bg: "#F0F4F3"': 'bg: "#0F172A"',           // Dark mode BG
  'card: "#FFFFFF"': 'card: "#1E293B"',         // Dark card
  'cardAlt: "#F7FAF9"': 'cardAlt: "#1E293B"',
  
  // Core colors
  'dark: "#0D2B1F"': 'dark: "#0F172A"',         // Dark Mode BG
  'text: "#1B3A2D"': 'text: "#F1F5F9"',         // Light text on dark
  'sub: "#5A7A6A"': 'sub: "#94A3B8"',           // Neutral gray lighter
  'muted: "#8FA89A"': 'muted: "#64748B"',       // Neutral Gray
  'border: "#D4E3DB"': 'border: "#334155"',
  'borderLight: "#E8F0EC"': 'borderLight: "#1E293B"',
  
  // Brand colors
  'green: "#00875A"': 'green: "#22C55E"',        // Vital Green
  'greenLight: "#E3F5ED"': 'greenLight: "#052E16"',
  'greenDark: "#005C3E"': 'greenDark: "#4ADE80"',
  'teal: "#008B8B"': 'teal: "#34D399"',          // Accent Glow
  'tealLight: "#E0F4F4"': 'tealLight: "#042F2E"',
  'purple: "#6847C0"': 'purple: "#0A2F5E"',      // PreVita Blue
  'purpleLight: "#EDE7F9"': 'purpleLight: "#0A2F5E22"',
  'amber: "#B8860B"': 'amber: "#F59E0B"',
  'amberLight: "#FFF4D6"': 'amberLight: "#422006"',
  'coral: "#C0392B"': 'coral: "#EF4444"',
  'coralLight: "#FCE8E6"': 'coralLight: "#450A0A"',
  'blue: "#1565C0"': 'blue: "#1E40AF"',
  'blueLight: "#E3F0FC"': 'blueLight: "#0A2F5E33"',
};

for (const [old, newVal] of Object.entries(colorReplacements)) {
  code = code.replace(old, newVal);
}

// ═══════════════════════════════════════════════════════════════
// 2. REPLACE TYPOGRAPHY
// ═══════════════════════════════════════════════════════════════

// Replace font family
code = code.replace(
  /const font = `[^`]+`;/,
  "const font = `'Inter', 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif`;"
);

// Replace Google Fonts link
code = code.replace(
  /<link href="https:\/\/fonts\.googleapis\.com[^"]*" rel="stylesheet" \/>/,
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap" rel="stylesheet" />'
);

// ═══════════════════════════════════════════════════════════════
// 3. FIX HEADER COLORS (already dark, need to adjust for new scheme)
// ═══════════════════════════════════════════════════════════════

// Header background - use PreVita Blue
code = code.replace(
  'background: C.dark, padding: "0 20px"',
  'background: "#0A2F5E", padding: "0 20px"'
);

// Network badge
code = code.replace(
  /background: "rgba\(0,135,90,0\.2\)", color: "#4ADE80"/,
  'background: "rgba(34,197,94,0.2)", color: "#22C55E"'
);

// ═══════════════════════════════════════════════════════════════
// 4. FIX LIGHT ELEMENTS FOR DARK MODE
// ═══════════════════════════════════════════════════════════════

// Connection banners
code = code.replace(
  'background: C.amberLight, border: `1px solid ${C.amber}33`',
  'background: "#422006", border: "1px solid #F59E0B33"'
);
code = code.replace(
  'background: C.greenLight, border: `1px solid ${C.green}33`',
  'background: "#052E16", border: "1px solid #22C55E33"'
);

// Footer text color
code = code.replace(
  /color: C\.green, textDecoration: "none"/g,
  'color: "#22C55E", textDecoration: "none"'
);

// ═══════════════════════════════════════════════════════════════
// 5. ADD VIDEO SPLASH SCREEN
// ═══════════════════════════════════════════════════════════════

// Add showSplash state
code = code.replace(
  'const [tab, setTab] = useState(0);',
  'const [tab, setTab] = useState(0);\n  const [showSplash, setShowSplash] = useState(true);'
);

// Add splash screen component before the main return
const splashScreen = `
    if (showSplash) {
      return (
        <div style={{
          position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
          background: "#0F172A", display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 9999, cursor: "pointer",
        }} onClick={() => setShowSplash(false)}>
          <video
            autoPlay muted playsInline
            onEnded={() => setShowSplash(false)}
            style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
          >
            <source src="/Videoabertura.mp4" type="video/mp4" />
          </video>
          <div style={{
            position: "absolute", bottom: 40, color: "#64748B",
            fontSize: 13, fontFamily: font, letterSpacing: 0.5,
          }}>
            Toque para pular
          </div>
        </div>
      );
    }
`;

// Insert splash before the main return in the default export
code = code.replace(
  /return \(\s*<div style=\{S\.app\}>/,
  splashScreen + '\n    return (\n    <div style={S.app}>'
);

// ═══════════════════════════════════════════════════════════════
// 6. UPDATE LOGO to show Pre + Vita with correct weights
// ═══════════════════════════════════════════════════════════════

// Replace the simple logo text
code = code.replace(
  '<span style={S.logoText}>PreVita</span>',
  '<span style={S.logoText}><span style={{fontWeight:500}}>Pre</span><span style={{fontWeight:700}}>Vita</span></span>'
);

// Update logo mark colors
code = code.replace(
  'width: 32, height: 32, borderRadius: 8, background: C.green',
  'width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #0A2F5E, #1E40AF)"'
);

// ═══════════════════════════════════════════════════════════════
// 7. FIX INPUT/SELECT FOR DARK MODE
// ═══════════════════════════════════════════════════════════════

code = code.replace(
  /background: C\.cardAlt, color: C\.text, fontFamily: font,\s*fontWeight: 500, outline: "none",\s*\}/,
  'background: "#0F172A", color: "#F1F5F9", fontFamily: font, fontWeight: 500, outline: "none", }'
);

code = code.replace(
  /background: C\.cardAlt, color: C\.text, fontFamily: font,\s*width: "100%"/,
  'background: "#0F172A", color: "#F1F5F9", fontFamily: font, width: "100%"'
);

fs.writeFileSync(path, code);
console.log("✅ PreVita rebrand complete!");
console.log("   - Dark mode with official palette");
console.log("   - Inter typography");
console.log("   - Video splash screen");
console.log("   - Pre/Vita logo weights");
