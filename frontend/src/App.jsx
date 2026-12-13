import { useState, useRef, useEffect, useCallback } from "react";

// ─── Speech Recognition ───────────────────────────────────────────────────────
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) {
  recognition.continuous = false;
  recognition.lang = "en-US";
  recognition.interimResults = false;
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const TOPICS = [
  "AI will replace human jobs",
  "Social media does more harm than good",
  "Video games are beneficial for society",
  "Money brings happiness",
  "College education is overrated",
  "Work from home is better than office",
  "Free will is an illusion",
  "Humans are inherently selfish",
  "Morality is subjective",
  "Nuclear energy is the future",
  "Space exploration is a waste of resources",
  "Democracy is the best system of government",
  "Capitalism has failed the middle class",
  "Technology is making us less intelligent",
  "Universal basic income should be implemented",
  "Consciousness can exist in machines",
  "The gig economy exploits workers",
  "Standardised testing should be abolished",
];

const TOPIC_CATEGORIES = {
  Technology: ["AI will replace human jobs", "Social media does more harm than good", "Technology is making us less intelligent", "Consciousness can exist in machines"],
  Society: ["Democracy is the best system of government", "Standardised testing should be abolished", "Universal basic income should be implemented", "Cancel culture has gone too far"],
  Philosophy: ["Free will is an illusion", "Humans are inherently selfish", "Morality is subjective", "Happiness is more important than truth"],
  Economics: ["Capitalism has failed the middle class", "Money brings happiness", "The gig economy exploits workers", "Space exploration is a waste of resources"],
  Lifestyle: ["Work from home is better than office", "College education is overrated", "Video games are beneficial for society"],
};

const DEBATE_STYLES = {
  standard: { name: "Standard", icon: "⚔️", desc: "No-holds-barred" },
  oxford: { name: "Oxford", icon: "🎓", desc: "Formal & civil" },
  socratic: { name: "Socratic", icon: "❓", desc: "Question-driven" },
  "lincoln-douglas": { name: "Lincoln–Douglas", icon: "⚖️", desc: "Values-based" },
};

const PERSONAS = {
  Scientist: {
    emoji: "🔬", desc: "Logic, evidence & facts.", color: "#4f9eff", bgColor: "#0a1628",
    voice: { pitch: 0.95, rate: 0.88, volume: 0.95, lang: "en-US" }, art: "scientist",
  },
  Philosopher: {
    emoji: "🧠", desc: "Asks the deep questions.", color: "#a78bfa", bgColor: "#130d24",
    voice: { pitch: 0.82, rate: 0.80, volume: 0.92, lang: "en-GB" }, art: "philosopher",
  },
  Doomer: {
    emoji: "💀", desc: "Risks & dark consequences.", color: "#f87171", bgColor: "#1a0808",
    voice: { pitch: 0.72, rate: 0.82, volume: 0.9, lang: "en-US" }, art: "doomer",
  },
  Optimist: {
    emoji: "🌟", desc: "Progress & hope always win.", color: "#fbbf24", bgColor: "#1a1208",
    voice: { pitch: 1.18, rate: 1.02, volume: 1.0, lang: "en-US" }, art: "optimist",
  },
  Capitalist: {
    emoji: "💰", desc: "Markets, profit & competition.", color: "#34d399", bgColor: "#081a12",
    voice: { pitch: 1.02, rate: 0.98, volume: 0.95, lang: "en-US" }, art: "capitalist",
  },
  Socialist: {
    emoji: "✊", desc: "Equality & collective welfare.", color: "#fb923c", bgColor: "#1a0e08",
    voice: { pitch: 1.05, rate: 0.93, volume: 1.0, lang: "en-US" }, art: "socialist",
  },
  Lawyer: {
    emoji: "⚖️", desc: "Precedent, proof & procedure.", color: "#94a3b8", bgColor: "#0f1520",
    voice: { pitch: 0.90, rate: 0.85, volume: 0.95, lang: "en-US" }, art: "lawyer",
  },
  Comedian: {
    emoji: "🎭", desc: "Wit, satire & absurdity.", color: "#f472b6", bgColor: "#1a0815",
    voice: { pitch: 1.12, rate: 1.08, volume: 1.0, lang: "en-US" }, art: "comedian",
  },
};

// ─── SVG Characters ───────────────────────────────────────────────────────────
function CharacterSVG({ type, color, talking, side }) {
  const flip = side === "right" ? "scale(-1,1)" : "scale(1,1)";
  const chars = {
    scientist: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`sg-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.18" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#sg-${side})`} />
        <rect x="22" y="98" width="76" height="72" rx="8" fill="#e8eef8" />
        <rect x="22" y="98" width="76" height="72" rx="8" fill="none" stroke={color} strokeWidth="1.5" strokeOpacity="0.4" />
        <path d="M60 98 L44 115 L60 112 L76 115 Z" fill="#c8d4e8" />
        <rect x="34" y="118" width="18" height="12" rx="3" fill="none" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
        <rect x="38" y="115" width="3" height="8" rx="1" fill={color} />
        <rect x="43" y="115" width="3" height="6" rx="1" fill="#f87171" />
        <rect x="52" y="88" width="16" height="14" rx="4" fill="#f5d0a9" />
        <ellipse cx="60" cy="66" rx="26" ry="28" fill="#f5d0a9" />
        <ellipse cx="60" cy="42" rx="26" ry="10" fill="#3d2b1f" />
        <rect x="34" y="40" width="52" height="10" rx="5" fill="#3d2b1f" />
        <ellipse cx="34" cy="66" rx="5" ry="7" fill="#f5d0a9" />
        <ellipse cx="86" cy="66" rx="5" ry="7" fill="#f5d0a9" />
        <circle cx="50" cy="63" r="9" fill="none" stroke={color} strokeWidth="2" />
        <circle cx="70" cy="63" r="9" fill="none" stroke={color} strokeWidth="2" />
        <line x1="59" y1="63" x2="61" y2="63" stroke={color} strokeWidth="2" />
        <ellipse cx="50" cy="63" rx="4" ry="4" fill="#2d3a4a" />
        <ellipse cx="70" cy="63" rx="4" ry="4" fill="#2d3a4a" />
        <ellipse cx="51" cy="62" rx="1.5" ry="1.5" fill="white" />
        <ellipse cx="71" cy="62" rx="1.5" ry="1.5" fill="white" />
        {talking ? <ellipse cx="60" cy="78" rx="7" ry="5" fill="#c0392b" /> : <path d="M53 77 Q60 81 67 77" fill="none" stroke="#8a5a4a" strokeWidth="2" strokeLinecap="round" />}
        <rect x="78" y="108" width="16" height="20" rx="2" fill="white" stroke={color} strokeWidth="1" strokeOpacity="0.6" />
        <rect x="82" y="104" width="8" height="5" rx="2" fill={color} fillOpacity="0.6" />
      </svg>
    ),
    philosopher: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`pg-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.15" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#pg-${side})`} />
        <path d="M20 100 Q30 95 60 98 Q90 95 100 100 L104 170 H16 Z" fill="#e8e0f0" />
        <path d="M60 98 Q45 110 38 140 Q50 135 60 112 Q70 135 82 140 Q75 110 60 98" fill={color} fillOpacity="0.12" />
        <rect x="53" y="88" width="14" height="14" rx="4" fill="#d4b896" />
        <ellipse cx="60" cy="64" rx="24" ry="26" fill="#d4b896" />
        <path d="M42 74 Q45 90 60 94 Q75 90 78 74 Q70 80 60 82 Q50 80 42 74" fill="#8a7a6a" />
        <path d="M36 56 Q38 40 60 38 Q82 40 84 56 Q78 48 60 46 Q42 48 36 56" fill="#8a8a8a" />
        <ellipse cx="36" cy="64" rx="5" ry="7" fill="#d4b896" />
        <ellipse cx="84" cy="64" rx="5" ry="7" fill="#d4b896" />
        <ellipse cx="51" cy="62" rx="5" ry="5" fill="#2a2020" />
        <ellipse cx="69" cy="62" rx="5" ry="5" fill="#2a2020" />
        <ellipse cx="52" cy="61" rx="2" ry="2" fill="white" />
        <ellipse cx="70" cy="61" rx="2" ry="2" fill="white" />
        {talking ? <ellipse cx="60" cy="82" rx="7" ry="5" fill="#8b3a3a" /> : <path d="M52 81 Q60 84 68 81" fill="none" stroke="#8a6a5a" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    ),
    doomer: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`dg-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.2" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#dg-${side})`} />
        <path d="M18 95 Q28 88 60 92 Q92 88 102 95 L106 170 H14 Z" fill="#1a1a2e" />
        <path d="M42 92 Q50 86 60 88 Q70 86 78 92 L75 105 Q70 99 60 100 Q50 99 45 105 Z" fill="#2a2a3e" />
        <rect x="53" y="82" width="14" height="14" rx="3" fill="#c0b0a0" />
        <ellipse cx="60" cy="62" rx="22" ry="24" fill="#c0b0a0" />
        <path d="M38 54 Q40 34 60 32 Q80 34 82 54 Q76 44 60 43 Q44 44 38 54" fill="#1a1008" />
        <ellipse cx="38" cy="62" rx="5" ry="6" fill="#c0b0a0" />
        <ellipse cx="82" cy="62" rx="5" ry="6" fill="#c0b0a0" />
        <ellipse cx="50" cy="62" rx="5" ry="5" fill="#1a0808" />
        <ellipse cx="70" cy="62" rx="5" ry="5" fill="#1a0808" />
        <ellipse cx="51" cy="61" rx="1.5" ry="1.5" fill={color} fillOpacity="0.8" />
        <ellipse cx="71" cy="61" rx="1.5" ry="1.5" fill={color} fillOpacity="0.8" />
        {talking ? <ellipse cx="60" cy="80" rx="7" ry="5" fill="#8b0000" /> : <path d="M52 80 Q60 76 68 80" fill="none" stroke="#7a5a5a" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    ),
    optimist: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`og-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.2" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#og-${side})`} />
        <path d="M22 100 Q32 94 60 97 Q88 94 98 100 L102 170 H18 Z" fill="#fef3c7" />
        <path d="M60 97 L46 112 L60 108 L74 112 Z" fill="#fde68a" />
        <polygon points="36,118 37.5,113 39,118 34,115 41,115" fill={color} />
        <rect x="53" y="87" width="14" height="14" rx="4" fill="#f9c784" />
        <ellipse cx="60" cy="64" rx="26" ry="28" fill="#f9c784" />
        <path d="M34 56 Q36 36 60 34 Q84 36 86 56 Q80 44 60 42 Q40 44 34 56" fill="#d97706" />
        <ellipse cx="34" cy="64" rx="5" ry="7" fill="#f9c784" />
        <ellipse cx="86" cy="64" rx="5" ry="7" fill="#f9c784" />
        <ellipse cx="44" cy="74" rx="7" ry="5" fill="#f87171" fillOpacity="0.3" />
        <ellipse cx="76" cy="74" rx="7" ry="5" fill="#f87171" fillOpacity="0.3" />
        <ellipse cx="50" cy="62" rx="7" ry="7" fill="white" />
        <ellipse cx="70" cy="62" rx="7" ry="7" fill="white" />
        <ellipse cx="51" cy="62" rx="5" ry="5" fill="#1a3a1a" />
        <ellipse cx="71" cy="62" rx="5" ry="5" fill="#1a3a1a" />
        <ellipse cx="52" cy="61" rx="2" ry="2" fill="white" />
        <ellipse cx="72" cy="61" rx="2" ry="2" fill="white" />
        {talking ? <path d="M48 80 Q60 92 72 80" fill="#c0392b" stroke="#c0392b" strokeWidth="0.5" /> : <path d="M48 80 Q60 90 72 80" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />}
      </svg>
    ),
    capitalist: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`cg-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.15" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#cg-${side})`} />
        <path d="M20 98 Q30 92 60 96 Q90 92 100 98 L104 170 H16 Z" fill="#1e293b" />
        <path d="M60 96 L50 110 L60 107 L70 110 Z" fill="#f8fafc" />
        <path d="M60 107 L56 120 L60 118 L64 120 L60 107" fill={color} fillOpacity="0.8" />
        <rect x="53" y="86" width="14" height="14" rx="3" fill="#e8c898" />
        <path d="M36 64 Q36 38 60 36 Q84 38 84 64 Q84 84 72 88 Q60 92 48 88 Q36 84 36 64" fill="#e8c898" />
        <path d="M36 56 Q38 36 60 34 Q82 36 84 56 Q78 44 60 42 Q42 44 36 56" fill="#2d1b00" />
        <ellipse cx="36" cy="64" rx="5" ry="7" fill="#e8c898" />
        <ellipse cx="84" cy="64" rx="5" ry="7" fill="#e8c898" />
        <ellipse cx="50" cy="61" rx="6" ry="5.5" fill="white" />
        <ellipse cx="70" cy="61" rx="6" ry="5.5" fill="white" />
        <ellipse cx="51" cy="61" rx="4" ry="4" fill="#1a2a0a" />
        <ellipse cx="71" cy="61" rx="4" ry="4" fill="#1a2a0a" />
        <ellipse cx="52" cy="60" rx="1.5" ry="1.5" fill="white" />
        <ellipse cx="72" cy="60" rx="1.5" ry="1.5" fill="white" />
        {talking ? <ellipse cx="60" cy="78" rx="7" ry="5" fill="#7a2020" /> : <path d="M52 76 Q60 80 68 76" fill="none" stroke="#9a6a4a" strokeWidth="2" strokeLinecap="round" />}
        <rect x="16" y="116" width="20" height="14" rx="3" fill="#2d1b00" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
        <rect x="22" y="112" width="8" height="5" rx="2" fill="none" stroke={color} strokeWidth="1.5" strokeOpacity="0.7" />
      </svg>
    ),
    socialist: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`slg-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.18" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#slg-${side})`} />
        <path d="M20 100 Q30 94 60 97 Q90 94 100 100 L104 170 H16 Z" fill="#7c2d12" />
        <path d="M44 97 Q60 104 76 97 Q72 108 60 112 Q48 108 44 97" fill={color} fillOpacity="0.7" />
        <rect x="53" y="87" width="14" height="14" rx="4" fill="#c8a878" />
        <ellipse cx="60" cy="64" rx="25" ry="27" fill="#c8a878" />
        <ellipse cx="60" cy="44" rx="25" ry="12" fill="#1a0a00" />
        <circle cx="42" cy="48" r="5" fill="#1a0a00" /><circle cx="50" cy="42" r="5" fill="#1a0a00" /><circle cx="60" cy="40" r="5" fill="#1a0a00" /><circle cx="70" cy="42" r="5" fill="#1a0a00" /><circle cx="78" cy="48" r="5" fill="#1a0a00" />
        <ellipse cx="35" cy="64" rx="5" ry="7" fill="#c8a878" />
        <ellipse cx="85" cy="64" rx="5" ry="7" fill="#c8a878" />
        <ellipse cx="50" cy="62" rx="6" ry="5.5" fill="white" />
        <ellipse cx="70" cy="62" rx="6" ry="5.5" fill="white" />
        <ellipse cx="51" cy="62" rx="4" ry="4" fill="#2a1a00" />
        <ellipse cx="71" cy="62" rx="4" ry="4" fill="#2a1a00" />
        <ellipse cx="52" cy="61" rx="1.5" ry="1.5" fill="white" />
        <ellipse cx="72" cy="61" rx="1.5" ry="1.5" fill="white" />
        {talking ? <path d="M49 82 Q60 92 71 82" fill="#8b1a1a" stroke="#8b1a1a" strokeWidth="0.5" /> : <path d="M50 82 Q60 87 70 82" fill="none" stroke="#8a5a3a" strokeWidth="2.5" strokeLinecap="round" />}
        <rect x="78" y="100" width="3" height="36" rx="1" fill="#5a3a1a" />
        <rect x="75" y="100" width="28" height="18" rx="2" fill={color} fillOpacity="0.8" />
      </svg>
    ),
    lawyer: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`lw-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.12" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#lw-${side})`} />
        <path d="M18 96 Q28 90 60 94 Q92 90 102 96 L106 170 H14 Z" fill="#1e2638" />
        <rect x="50" y="88" width="20" height="4" rx="2" fill="#e8e0d0" />
        <path d="M50 92 Q44 96 44 110 L50 120 Q60 124 70 120 L76 110 Q76 96 70 92 Z" fill="#e8e0d0" />
        <rect x="52" y="84" width="16" height="12" rx="3" fill="#d8c8a8" />
        <ellipse cx="60" cy="64" rx="24" ry="26" fill="#d8c8a8" />
        <path d="M36 50 Q38 32 60 30 Q82 32 84 50 Q78 40 60 38 Q42 40 36 50" fill="#1a1208" />
        <ellipse cx="36" cy="64" rx="5" ry="6" fill="#d8c8a8" />
        <ellipse cx="84" cy="64" rx="5" ry="6" fill="#d8c8a8" />
        <ellipse cx="50" cy="62" rx="5" ry="5" fill="#1a1a2a" />
        <ellipse cx="70" cy="62" rx="5" ry="5" fill="#1a1a2a" />
        <ellipse cx="51" cy="61" rx="2" ry="2" fill="white" />
        <ellipse cx="71" cy="61" rx="2" ry="2" fill="white" />
        {talking ? <ellipse cx="60" cy="78" rx="7" ry="5" fill="#7a2020" /> : <path d="M53 77 Q60 80 67 77" fill="none" stroke="#8a6a5a" strokeWidth="2" strokeLinecap="round" />}
        <rect x="72" y="106" width="22" height="30" rx="2" fill="#f8f4ec" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
        <line x1="76" y1="114" x2="90" y2="114" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
        <line x1="76" y1="119" x2="90" y2="119" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
        <line x1="76" y1="124" x2="84" y2="124" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
      </svg>
    ),
    comedian: (
      <svg viewBox="0 0 120 180" xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
        <defs><radialGradient id={`cm-${side}`} cx="50%" cy="40%" r="55%"><stop offset="0%" stopColor={color} stopOpacity="0.2" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx="60" cy="90" rx="52" ry="72" fill={`url(#cm-${side})`} />
        <path d="M20 98 Q30 92 60 96 Q90 92 100 98 L104 170 H16 Z" fill="#2d1a2e" />
        <ellipse cx="32" cy="54" rx="10" ry="4" fill={color} fillOpacity="0.7" />
        <ellipse cx="88" cy="54" rx="10" ry="4" fill={color} fillOpacity="0.7" />
        <rect x="38" y="44" width="44" height="14" rx="7" fill={color} fillOpacity="0.6" />
        <rect x="53" y="87" width="14" height="14" rx="4" fill="#f5c4d0" />
        <ellipse cx="60" cy="64" rx="26" ry="28" fill="#f5c4d0" />
        <ellipse cx="44" cy="72" rx="8" ry="5" fill={color} fillOpacity="0.2" />
        <ellipse cx="76" cy="72" rx="8" ry="5" fill={color} fillOpacity="0.2" />
        <ellipse cx="34" cy="64" rx="5" ry="7" fill="#f5c4d0" />
        <ellipse cx="86" cy="64" rx="5" ry="7" fill="#f5c4d0" />
        <ellipse cx="50" cy="60" rx="7" ry="7" fill="white" />
        <ellipse cx="70" cy="60" rx="7" ry="7" fill="white" />
        <ellipse cx="51" cy="60" rx="5" ry="5" fill="#2a1030" />
        <ellipse cx="71" cy="60" rx="5" ry="5" fill="#2a1030" />
        <ellipse cx="52" cy="59" rx="2" ry="2" fill="white" />
        <ellipse cx="72" cy="59" rx="2" ry="2" fill="white" />
        {talking
          ? <path d="M46 80 Q60 96 74 80" fill={color} fillOpacity="0.5" stroke={color} strokeWidth="1" />
          : <path d="M46 80 Q60 94 74 80" fill="none" stroke="#b04080" strokeWidth="2.5" strokeLinecap="round" />
        }
        <circle cx="86" cy="110" r="14" fill={color} fillOpacity="0.15" stroke={color} strokeWidth="1" strokeOpacity="0.4" />
        <text x="86" y="115" textAnchor="middle" fontSize="12" fill={color}>mic</text>
      </svg>
    ),
  };
  return (
    <div style={{ transform: flip, transformOrigin: "center", width: "100%", height: "100%" }}>
      {chars[type] || chars.scientist}
    </div>
  );
}

// ─── TTS Engine ───────────────────────────────────────────────────────────────
function useTTS() {
  const speaking = useRef(false);

  const getVoice = (lang) => {
    const voices = window.speechSynthesis?.getVoices() || [];
    const preferred = voices.filter(v => v.lang.startsWith(lang) && v.localService);
    if (preferred.length) return preferred[0];
    return voices.find(v => v.lang.startsWith(lang)) || voices[0] || null;
  };

  const splitSentences = (text) => text.match(/[^.!?]+[.!?]+/g) || [text];

  const speak = useCallback((text, personaKey, onStart, onEnd) => {
    if (!window.speechSynthesis) { onEnd?.(); return; }
    window.speechSynthesis.cancel();
    speaking.current = true;
    onStart?.();

    const meta = PERSONAS[personaKey] || PERSONAS.Scientist;
    const sentences = splitSentences(text);
    let idx = 0;

    const speakNext = () => {
      if (idx >= sentences.length) { speaking.current = false; onEnd?.(); return; }
      const sentence = sentences[idx].trim();
      if (!sentence) { idx++; speakNext(); return; }

      const utter = new SpeechSynthesisUtterance(sentence);
      utter.pitch = meta.voice.pitch;
      utter.rate = meta.voice.rate;
      utter.volume = meta.voice.volume ?? 1;
      const trySetVoice = () => { const v = getVoice(meta.voice.lang); if (v) utter.voice = v; };
      trySetVoice();
      setTimeout(trySetVoice, 80);
      utter.onend = () => { idx++; setTimeout(speakNext, 80 + Math.random() * 80); };
      utter.onerror = () => { idx++; speakNext(); };
      window.speechSynthesis.speak(utter);
    };
    speakNext();
  }, []);

  const cancel = useCallback(() => { window.speechSynthesis?.cancel(); speaking.current = false; }, []);
  return { speak, cancel, isSpeaking: () => speaking.current };
}

// ─── Score Meter ──────────────────────────────────────────────────────────────
function ScoreMeter({ scores }) {
  if (!scores) return null;
  const metrics = [
    { key: "logic", label: "Logic", color: "#4f9eff" },
    { key: "evidence", label: "Evidence", color: "#34d399" },
    { key: "rhetoric", label: "Rhetoric", color: "#a78bfa" },
    { key: "relevance", label: "Relevance", color: "#fbbf24" },
  ];
  return (
    <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "10px 14px", marginTop: 8 }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>
        Argument Strength · {scores.overall}/10
      </div>
      {metrics.map(m => (
        <div key={m.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
          <span style={{ fontSize: 11, color: "var(--muted)", width: 62, flexShrink: 0 }}>{m.label}</span>
          <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ width: `${(scores[m.key] / 10) * 100}%`, height: "100%", background: m.color, borderRadius: 2, transition: "width 0.6s ease" }} />
          </div>
          <span style={{ fontSize: 11, color: m.color, width: 16, textAlign: "right", flexShrink: 0 }}>{scores[m.key]}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Audience Reactions ───────────────────────────────────────────────────────
function AudienceReaction({ side }) {
  const [particles, setParticles] = useState([]);
  const reactions = side === "for"
    ? ["👏", "🎯", "💪", "🔥", "✅", "💡"]
    : ["🤔", "❌", "💀", "⚡", "🔥", "👀"];

  useEffect(() => {
    const id = Math.random();
    const newParticles = Array.from({ length: 6 }, (_, i) => ({
      id: `${id}-${i}`,
      emoji: reactions[i % reactions.length],
      x: 20 + Math.random() * 60,
      delay: i * 0.1,
    }));
    setParticles(newParticles);
    const t = setTimeout(() => setParticles([]), 2000);
    return () => clearTimeout(t);
  }, [side]);

  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, pointerEvents: "none", overflow: "hidden", height: 80 }}>
      {particles.map(p => (
        <div key={p.id} style={{
          position: "absolute", left: `${p.x}%`, bottom: 0,
          fontSize: 18, animation: `floatUp 1.8s ease-out ${p.delay}s both`,
        }}>{p.emoji}</div>
      ))}
    </div>
  );
}

// ─── Round Timer ──────────────────────────────────────────────────────────────
function RoundTimer({ active, seconds = 90, onExpire }) {
  const [remaining, setRemaining] = useState(seconds);
  const ref = useRef(null);

  useEffect(() => {
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    if (!active) { clearInterval(ref.current); return; }
    ref.current = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) { clearInterval(ref.current); onExpire?.(); return 0; }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(ref.current);
  }, [active]);

  const pct = (remaining / seconds) * 100;
  const color = pct > 50 ? "#22d97a" : pct > 20 ? "#fbbf24" : "#f5445a";
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ position: "relative", width: 36, height: 36 }}>
        <svg width="36" height="36" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15" fill="none" stroke={color} strokeWidth="3"
            strokeDasharray={`${2 * Math.PI * 15}`}
            strokeDashoffset={`${2 * Math.PI * 15 * (1 - pct / 100)}`}
            strokeLinecap="round"
            style={{ transformOrigin: "18px 18px", transform: "rotate(-90deg)", transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color }}>
          {mm}:{ss}
        </div>
      </div>
    </div>
  );
}

// ─── Session Stats ────────────────────────────────────────────────────────────
function SessionStats({ stats }) {
  if (!stats.total) return null;
  return (
    <div style={{ display: "flex", gap: 12, padding: "10px 16px", background: "var(--surface2)", borderRadius: 10, border: "1px solid var(--border)", marginBottom: 14 }}>
      <div style={{ textAlign: "center", flex: 1 }}>
        <div style={{ fontSize: 18, fontFamily: "var(--font-d)", color: "var(--text)" }}>{stats.total}</div>
        <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Debates</div>
      </div>
      <div style={{ textAlign: "center", flex: 1 }}>
        <div style={{ fontSize: 18, fontFamily: "var(--font-d)", color: "var(--for)" }}>{stats.forWins}</div>
        <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>FOR Wins</div>
      </div>
      <div style={{ textAlign: "center", flex: 1 }}>
        <div style={{ fontSize: 18, fontFamily: "var(--font-d)", color: "var(--against)" }}>{stats.againstWins}</div>
        <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>AGAINST Wins</div>
      </div>
      <div style={{ textAlign: "center", flex: 1 }}>
        <div style={{ fontSize: 18, fontFamily: "var(--font-d)", color: "var(--accent)" }}>{stats.ties}</div>
        <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>Ties</div>
      </div>
    </div>
  );
}

// ─── Fact Check Pill ──────────────────────────────────────────────────────────
function FactCheckResult({ result, loading }) {
  if (!result && !loading) return null;
  return (
    <div style={{
      background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.25)",
      borderRadius: 8, padding: "8px 12px", marginTop: 8, fontSize: 12, color: "#fbbf24", lineHeight: 1.6,
    }}>
      <span style={{ fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginRight: 6 }}>🔍 Fact Check</span>
      {loading ? <span style={{ fontStyle: "italic", color: "var(--muted)" }}>Checking…</span> : result}
    </div>
  );
}

// ─── Share / Copy ─────────────────────────────────────────────────────────────
function buildTranscriptText({ topic, debateLog, mode, personaA, personaB }) {
  const header = `DEBATE ARENA TRANSCRIPT\nTopic: "${topic}"\n${"─".repeat(48)}\n`;
  const body = debateLog.map((r, i) =>
    mode === "ai_vs_ai"
      ? `Round ${i + 1}\n  FOR (${personaA}): ${r.A}\n  AGAINST (${personaB}): ${r.B}`
      : `Round ${i + 1}\n  You: ${r.user}\n  AI: ${r.ai}`
  ).join("\n\n");
  return header + body;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const cls = (...args) => args.filter(Boolean).join(" ");

// ─── Styles ───────────────────────────────────────────────────────────────────
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap');
  @keyframes floatUp { from { transform:translateY(0); opacity:1; } to { transform:translateY(-70px); opacity:0; } }
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #07090f; --surface: #0d1219; --surface2: #131b27;
    --border: rgba(255,255,255,0.07); --border-h: rgba(255,255,255,0.13);
    --for: #22d97a; --for-dim: rgba(34,217,122,0.1);
    --against: #f5445a; --against-dim: rgba(245,68,90,0.1);
    --accent: #4f7fff; --accent-dim: rgba(79,127,255,0.14);
    --text: #eef0f6; --muted: #64748b; --label: #94a3b8;
    --font-d: 'Bebas Neue', sans-serif; --font-b: 'DM Sans', sans-serif;
    --r: 10px; --rl: 16px;
  }
  body { background: var(--bg); }
  .root {
    min-height: 100vh; background: var(--bg); color: var(--text);
    font-family: var(--font-b); display: flex; flex-direction: column;
    align-items: center; padding: 44px 16px 100px;
  }
  .hdr { text-align: center; margin-bottom: 44px; }
  .hdr-badge {
    display: inline-block; font-size: 10px; font-weight: 600;
    letter-spacing: 0.16em; text-transform: uppercase;
    color: var(--accent); background: var(--accent-dim);
    border: 1px solid rgba(79,127,255,0.28); border-radius: 100px;
    padding: 4px 14px; margin-bottom: 14px;
  }
  .hdr h1 {
    font-family: var(--font-d); font-size: clamp(50px, 9vw, 84px);
    letter-spacing: 0.04em; line-height: 1;
    background: linear-gradient(130deg, #fff 25%, #475569 100%);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
  }
  .hdr p { margin-top: 8px; font-size: 14px; color: var(--muted); font-weight: 300; }
  .card {
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--rl);
    width: 100%; max-width: 680px; padding: 26px; margin-bottom: 22px;
    transition: border-color 0.2s;
  }
  .card:hover { border-color: var(--border-h); }
  .clabel {
    font-size: 10px; font-weight: 600; letter-spacing: 0.13em; text-transform: uppercase;
    color: var(--muted); margin-bottom: 12px; display: block;
  }
  .topic-row { display: flex; gap: 8px; margin-bottom: 18px; }
  .topic-input {
    flex: 1; background: var(--surface2); border: 1px solid var(--border); border-radius: var(--r);
    color: var(--text); font-family: var(--font-b); font-size: 15px; padding: 12px 16px;
    outline: none; transition: border-color 0.2s;
  }
  .topic-input::placeholder { color: var(--muted); }
  .topic-input:focus { border-color: var(--accent); }
  .ibtn {
    background: var(--surface2); border: 1px solid var(--border); border-radius: var(--r);
    color: var(--label); font-size: 17px;
    width: 44px; height: 44px; display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: all 0.15s; flex-shrink: 0; user-select: none;
  }
  .ibtn:hover { background: var(--border-h); color: var(--text); }
  .ibtn.on { background: rgba(245,68,90,0.14); border-color: var(--against); color: var(--against); }
  .tabs {
    display: flex; background: var(--surface2); border-radius: var(--r);
    padding: 4px; margin-bottom: 18px; border: 1px solid var(--border);
  }
  .tab {
    flex: 1; padding: 9px 0; text-align: center; font-size: 13px; font-weight: 500;
    color: var(--muted); cursor: pointer; border-radius: 7px;
    transition: background 0.2s, color 0.2s; user-select: none;
  }
  .tab.act { background: var(--surface); color: var(--text); box-shadow: 0 1px 4px rgba(0,0,0,0.5); }
  .round-selector { display: flex; gap: 8px; margin-bottom: 18px; }
  .rslt {
    flex: 1; padding: 10px; border-radius: var(--r); border: 1px solid var(--border);
    background: var(--surface2); color: var(--muted); font-family: var(--font-b);
    font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s; text-align: center;
    user-select: none;
  }
  .rslt.act { border-color: var(--accent); background: var(--accent-dim); color: var(--text); }
  .persona-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px; }
  .pgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
  .pcell {
    background: var(--surface2); border: 1px solid var(--border); border-radius: var(--r);
    padding: 8px; cursor: pointer; transition: all 0.18s;
  }
  .pcell:hover { border-color: var(--border-h); }
  .pcell.sf { border-color: var(--for); background: var(--for-dim); }
  .pcell.sa { border-color: var(--against); background: var(--against-dim); }
  .pem { font-size: 16px; margin-bottom: 2px; }
  .pname { font-size: 11px; font-weight: 600; color: var(--text); }
  .pdesc { font-size: 9px; color: var(--muted); margin-top: 1px; line-height: 1.3; }
  .phead { font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 9px; display: block; }
  .phead.for { color: var(--for); }
  .phead.ag { color: var(--against); }
  .side-row { display: flex; gap: 8px; margin-bottom: 14px; }
  .sbtn {
    flex: 1; padding: 11px; border-radius: var(--r); border: 1px solid var(--border);
    background: var(--surface2); color: var(--muted); font-family: var(--font-b);
    font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s;
  }
  .sbtn.sf { border-color: var(--for); background: var(--for-dim); color: var(--for); }
  .sbtn.sa { border-color: var(--against); background: var(--against-dim); color: var(--against); }
  .dta {
    width: 100%; background: var(--surface2); border: 1px solid var(--border); border-radius: var(--r);
    color: var(--text); font-family: var(--font-b); font-size: 14px;
    padding: 12px 16px; resize: vertical; min-height: 90px; outline: none;
    margin-bottom: 14px; transition: border-color 0.2s; line-height: 1.6;
  }
  .dta::placeholder { color: var(--muted); }
  .dta:focus { border-color: var(--accent); }
  .dta:disabled { opacity: 0.5; cursor: not-allowed; }
  .start-btn {
    width: 100%; padding: 14px; border-radius: var(--r); border: none;
    background: linear-gradient(135deg, #3a6ff8, #6a3af8);
    color: #fff; font-family: var(--font-d); font-size: 22px; letter-spacing: 0.06em;
    cursor: pointer; transition: opacity 0.2s, transform 0.1s;
  }
  .start-btn:hover { opacity: 0.88; }
  .start-btn:active { transform: scale(0.99); }
  .start-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .stage-wrap { width: 100%; max-width: 920px; margin-bottom: 22px; animation: fadeUp 0.4s ease both; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
  .stage-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; padding: 0 4px; flex-wrap: wrap; gap: 10px; }
  .round-tag { font-family: var(--font-d); font-size: 30px; letter-spacing: 0.06em; }
  .pips { display: flex; gap: 7px; }
  .pip { height: 4px; border-radius: 2px; background: var(--border-h); transition: background 0.3s, width 0.3s; }
  .pip.done { background: var(--accent); }
  .scoreboard {
    display: flex; gap: 12px; align-items: center; justify-content: center;
    margin-bottom: 16px; padding: 12px 20px;
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--r);
  }
  .score-side { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .score-num { font-family: var(--font-d); font-size: 36px; line-height: 1; }
  .score-label { font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
  .vote-btns { display: flex; gap: 8px; margin-top: 10px; }
  .vote-btn {
    flex: 1; padding: 8px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--surface2); color: var(--muted); font-size: 12px; font-weight: 600;
    cursor: pointer; transition: all 0.2s; letter-spacing: 0.05em;
  }
  .vote-btn.vf:hover { border-color: var(--for); color: var(--for); background: var(--for-dim); }
  .vote-btn.va:hover { border-color: var(--against); color: var(--against); background: var(--against-dim); }
  .stage { display: grid; grid-template-columns: 1fr auto 1fr; gap: 0; align-items: end; position: relative; }
  .debater { display: flex; flex-direction: column; align-items: center; position: relative; }
  .debater.left { align-items: flex-start; padding-left: 8px; }
  .debater.right { align-items: flex-end; padding-right: 8px; }
  .char-frame { width: 140px; height: 210px; position: relative; flex-shrink: 0; }
  .char-frame.talking { animation: charBob 0.35s ease-in-out infinite alternate; }
  @keyframes charBob { from { transform: translateY(0); } to { transform: translateY(-6px); } }
  .bubble-wrap { width: 100%; display: flex; flex-direction: column; margin-bottom: 8px; }
  .debater.left .bubble-wrap { align-items: flex-start; }
  .debater.right .bubble-wrap { align-items: flex-end; }
  .bubble {
    max-width: 340px; background: var(--surface); border: 1px solid var(--border);
    border-radius: 14px; padding: 14px 18px; line-height: 1.65;
    font-size: 14px; color: var(--text); min-height: 60px; transition: border-color 0.3s;
  }
  .debater.left .bubble { border-radius: 4px 14px 14px 14px; border-left: 3px solid var(--for); }
  .debater.right .bubble { border-radius: 14px 4px 14px 14px; border-right: 3px solid var(--against); }
  .bubble.talking-for { border-left-color: var(--for); background: rgba(34,217,122,0.04); }
  .bubble.talking-ag { border-right-color: var(--against); background: rgba(245,68,90,0.04); }
  .bspeaker {
    font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
    margin-bottom: 7px; display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
  }
  .bspeaker.for { color: var(--for); }
  .bspeaker.ag { color: var(--against); }
  .bpersona { font-size: 10px; font-weight: 500; color: var(--muted); background: rgba(255,255,255,0.05); border-radius: 4px; padding: 1px 7px; text-transform: none; letter-spacing: 0.03em; }
  .btext { color: var(--text); }
  .thinking { color: var(--muted); font-style: italic; font-size: 13px; }
  .cursor { display: inline-block; width: 2px; height: 1em; background: var(--muted); border-radius: 1px; vertical-align: middle; margin-left: 2px; animation: blink 0.9s step-end infinite; }
  @keyframes blink { 50% { opacity: 0; } }
  .sound-wave { display: flex; align-items: center; gap: 3px; height: 20px; margin-left: 6px; }
  .wave-bar { width: 3px; background: currentColor; border-radius: 2px; animation: wavePulse 0.6s ease-in-out infinite alternate; }
  .wave-bar:nth-child(1) { height: 6px; animation-delay: 0s; }
  .wave-bar:nth-child(2) { height: 14px; animation-delay: 0.1s; }
  .wave-bar:nth-child(3) { height: 10px; animation-delay: 0.2s; }
  .wave-bar:nth-child(4) { height: 18px; animation-delay: 0.05s; }
  .wave-bar:nth-child(5) { height: 8px; animation-delay: 0.15s; }
  @keyframes wavePulse { from { transform: scaleY(0.4); opacity: 0.6; } to { transform: scaleY(1); opacity: 1; } }
  .vs-center { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 20px; gap: 8px; min-width: 60px; }
  .vs-label { font-family: var(--font-d); font-size: 28px; letter-spacing: 0.06em; color: var(--muted); }
  .floor-line { width: 1px; height: 80px; background: linear-gradient(to bottom, transparent, var(--border-h)); }
  .stage-floor { width: 100%; height: 3px; background: linear-gradient(90deg, transparent, var(--border-h) 20%, var(--border-h) 80%, transparent); margin-bottom: 4px; }
  .nameplate { display: inline-flex; align-items: center; gap: 6px; background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; padding: 5px 12px; margin-bottom: 10px; font-size: 12px; font-weight: 600; }
  .nameplate .dot { width: 6px; height: 6px; border-radius: 50%; }
  .actions { display: flex; gap: 10px; margin-top: 16px; padding: 0 4px; flex-wrap: wrap; }
  .next-btn {
    flex: 1; padding: 12px; border-radius: var(--r); border: 1px solid var(--border);
    background: transparent; color: var(--label); font-family: var(--font-b); font-size: 14px; font-weight: 500;
    cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: all 0.2s; min-width: 140px;
  }
  .next-btn:hover { border-color: var(--accent); color: var(--text); background: var(--accent-dim); }
  .next-btn:disabled { opacity: 0.38; cursor: not-allowed; }
  .next-btn.primary { background: linear-gradient(135deg, #3a6ff8, #6a3af8); border-color: transparent; color: white; }
  .next-btn.primary:hover { opacity: 0.88; background: linear-gradient(135deg, #3a6ff8, #6a3af8); }
  .icon-btn {
    padding: 12px 16px; border-radius: var(--r); border: 1px solid var(--border);
    background: transparent; color: var(--label); font-size: 16px;
    cursor: pointer; transition: all 0.2s;
  }
  .icon-btn:hover { border-color: var(--border-h); color: var(--text); }
  .icon-btn.active { border-color: var(--against); color: var(--against); background: var(--against-dim); }
  .verdict-box {
    background: linear-gradient(135deg, rgba(79,127,255,0.08), rgba(106,58,248,0.08));
    border: 1px solid rgba(79,127,255,0.2); border-radius: var(--r);
    padding: 20px 24px; margin-top: 16px;
  }
  .verdict-title { font-family: var(--font-d); font-size: 22px; letter-spacing: 0.06em; color: var(--accent); margin-bottom: 10px; }
  .verdict-text { font-size: 14px; line-height: 1.7; color: var(--label); }
  .verdict-loading { color: var(--muted); font-style: italic; font-size: 13px; }
  .log-wrap { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 16px; }
  .log-title { font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); margin-bottom: 12px; }
  .log-round { margin-bottom: 12px; padding: 12px; background: var(--surface2); border-radius: var(--r); border: 1px solid var(--border); }
  .log-round-num { font-size: 10px; font-weight: 700; color: var(--accent); letter-spacing: 0.08em; margin-bottom: 8px; }
  .log-entry { font-size: 13px; line-height: 1.6; margin-bottom: 6px; color: var(--label); }
  .log-entry span { font-weight: 600; margin-right: 6px; }
  .log-entry span.for { color: var(--for); }
  .log-entry span.ag { color: var(--against); }
  .user-stage { width: 100%; max-width: 680px; animation: fadeUp 0.4s ease both; }
  .user-input-row { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
  .user-round-header { font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent); margin-bottom: 12px; }
  .loading { text-align: center; padding: 36px 0; }
  .dots span { display: inline-block; font-size: 22px; color: var(--muted); animation: dotBounce 1.2s infinite ease-in-out; }
  .dots span:nth-child(2) { animation-delay: 0.2s; }
  .dots span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes dotBounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-10px); } }
  .reset-btn {
    padding: 10px 20px; border-radius: var(--r); border: 1px solid var(--border);
    background: transparent; color: var(--muted); font-family: var(--font-b); font-size: 13px;
    cursor: pointer; transition: all 0.2s;
  }
  .reset-btn:hover { border-color: var(--border-h); color: var(--text); }
  .winner-banner {
    padding: 14px 20px; border-radius: var(--r); text-align: center;
    font-family: var(--font-d); font-size: 22px; letter-spacing: 0.06em;
    margin-bottom: 14px; animation: fadeUp 0.5s ease;
  }
  .winner-banner.for { background: var(--for-dim); border: 1px solid var(--for); color: var(--for); }
  .winner-banner.against { background: var(--against-dim); border: 1px solid var(--against); color: var(--against); }
  .winner-banner.tie { background: var(--accent-dim); border: 1px solid var(--accent); color: var(--accent); }
  .style-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 18px; }
  .style-cell {
    background: var(--surface2); border: 1px solid var(--border); border-radius: var(--r);
    padding: 10px 8px; cursor: pointer; transition: all 0.18s; text-align: center;
  }
  .style-cell:hover { border-color: var(--border-h); }
  .style-cell.act { border-color: var(--accent); background: var(--accent-dim); }
  .style-icon { font-size: 18px; margin-bottom: 4px; }
  .style-name { font-size: 11px; font-weight: 600; color: var(--text); }
  .style-desc { font-size: 9px; color: var(--muted); margin-top: 2px; }
  .copy-toast {
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: var(--accent); color: white; padding: 10px 22px; border-radius: 100px;
    font-size: 13px; font-weight: 600; animation: fadeUp 0.3s ease;
    pointer-events: none; z-index: 999;
  }
  .topic-cats { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
  .cat-pill {
    padding: 4px 10px; border-radius: 100px; border: 1px solid var(--border);
    background: var(--surface2); color: var(--muted); font-size: 11px; font-weight: 500;
    cursor: pointer; transition: all 0.15s; user-select: none;
  }
  .cat-pill:hover { border-color: var(--accent); color: var(--text); }
  .cat-pill.act { border-color: var(--accent); color: var(--accent); background: var(--accent-dim); }
  .kbd {
    display: inline-flex; align-items: center; justify-content: center;
    background: rgba(255,255,255,0.06); border: 1px solid var(--border-h);
    border-radius: 4px; padding: 1px 6px; font-size: 10px; color: var(--muted);
    font-family: monospace; letter-spacing: 0; margin-left: 4px;
  }
`;

// ─── SoundWave ────────────────────────────────────────────────────────────────
function SoundWave({ color }) {
  return (
    <span className="sound-wave" style={{ color }}>
      {[1,2,3,4,5].map(i => <span key={i} className="wave-bar" />)}
    </span>
  );
}

// ─── PersonaGrid ──────────────────────────────────────────────────────────────
function PersonaGrid({ value, onChange, side }) {
  return (
    <div>
      <span className={cls("phead", side === "for" ? "for" : "ag")}>
        {side === "for" ? "⚔️ Arguing For" : "🛡️ Arguing Against"}
      </span>
      <div className="pgrid">
        {Object.entries(PERSONAS).map(([name, meta]) => (
          <div key={name}
            className={cls("pcell", value === name && side === "for" && "sf", value === name && side === "against" && "sa")}
            onClick={() => onChange(name)}>
            <div className="pem">{meta.emoji}</div>
            <div className="pname">{name}</div>
            <div className="pdesc">{meta.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Bubble ───────────────────────────────────────────────────────────────────
function Bubble({ side, persona, text, isTyping, isSpeaking, isUser }) {
  const meta = PERSONAS[persona] || {};
  const isFor = side === "for";
  return (
    <div className={cls("bubble",
      isSpeaking && isFor && "talking-for",
      isSpeaking && !isFor && "talking-ag"
    )}>
      <div className={cls("bspeaker", isFor ? "for" : "ag")}>
        {isFor ? "✅ FOR" : "❌ AGAINST"}
        {isUser
          ? <span className="bpersona">👤 You</span>
          : persona && <span className="bpersona">{meta.emoji} {persona}</span>
        }
        {isSpeaking && <SoundWave color={isFor ? "var(--for)" : "var(--against)"} />}
      </div>
      <div className="btext">
        {text
          ? <>{text}{isTyping && <span className="cursor" />}</>
          : <span className="thinking">{isTyping ? "Preparing argument…" : ""}</span>
        }
      </div>
    </div>
  );
}

// ─── Debater ──────────────────────────────────────────────────────────────────
function Debater({ side, persona, text, isTyping, isSpeaking, scores, onFactCheck, factCheck, factCheckLoading }) {
  const meta = PERSONAS[persona] || PERSONAS.Scientist;
  const isFor = side === "for";
  return (
    <div className={cls("debater", isFor ? "left" : "right")}>
      <div className="bubble-wrap">
        <Bubble side={side} persona={persona} text={text} isTyping={isTyping} isSpeaking={isSpeaking} />
        {text && !isTyping && scores && <ScoreMeter scores={scores} />}
        {text && !isTyping && (
          <button
            onClick={() => onFactCheck?.(text, side)}
            style={{
              marginTop: 6, padding: "4px 10px", borderRadius: 6,
              border: "1px solid rgba(251,191,36,0.25)", background: "rgba(251,191,36,0.06)",
              color: "#fbbf24", fontSize: 11, cursor: "pointer", transition: "all 0.2s",
            }}
          >🔍 Fact Check</button>
        )}
        <FactCheckResult result={factCheck} loading={factCheckLoading} />
      </div>
      <div className="nameplate">
        <span className="dot" style={{ background: meta.color }} />
        <span style={{ color: meta.color }}>{persona}</span>
        <span style={{ color: "var(--muted)", fontWeight: 400 }}>{isFor ? "· FOR" : "· AGAINST"}</span>
      </div>
      <div className={cls("char-frame", (isTyping || isSpeaking) && "talking")}
        style={{ background: meta.bgColor, borderRadius: "12px 12px 0 0" }}>
        <CharacterSVG type={meta.art} color={meta.color} talking={isTyping || isSpeaking} side={side} />
      </div>
    </div>
  );
}

// ─── ScoreBoard ───────────────────────────────────────────────────────────────
function ScoreBoard({ scores, onVote, votingEnabled }) {
  const total = scores.for + scores.against;
  const forPct = total > 0 ? Math.round((scores.for / total) * 100) : 50;
  const againstPct = 100 - forPct;
  return (
    <div className="scoreboard" style={{ flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 12, width: "100%", alignItems: "center" }}>
        <div className="score-side">
          <div className="score-num" style={{ color: "var(--for)" }}>{scores.for}</div>
          <div className="score-label" style={{ color: "var(--for)" }}>FOR votes</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", gap: 2 }}>
            <div style={{ width: `${forPct}%`, background: "var(--for)", borderRadius: "4px 0 0 4px", transition: "width 0.5s" }} />
            <div style={{ width: `${againstPct}%`, background: "var(--against)", borderRadius: "0 4px 4px 0", transition: "width 0.5s" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: "var(--muted)" }}>
            <span>{forPct}%</span><span>{againstPct}%</span>
          </div>
        </div>
        <div className="score-side">
          <div className="score-num" style={{ color: "var(--against)" }}>{scores.against}</div>
          <div className="score-label" style={{ color: "var(--against)" }}>AGAINST votes</div>
        </div>
      </div>
      {votingEnabled && (
        <div className="vote-btns" style={{ width: "100%" }}>
          <button className="vote-btn vf" onClick={() => onVote("for")}>👍 Vote FOR</button>
          <button className="vote-btn va" onClick={() => onVote("against")}>👍 Vote AGAINST</button>
        </div>
      )}
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  // Setup
  const [topic, setTopic] = useState("");
  const [topicCategory, setTopicCategory] = useState(null);
  const [mode, setMode] = useState("ai_vs_ai");
  const [userSide, setUserSide] = useState("for");
  const [personaA, setPersonaA] = useState("Scientist");
  const [personaB, setPersonaB] = useState("Philosopher");
  const [totalRounds, setTotalRounds] = useState(3);
  const [debateStyle, setDebateStyle] = useState("standard");
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [listening, setListening] = useState(false);
  const [showStylePicker, setShowStylePicker] = useState(false);

  // Scoring & reactions
  const [scoresA, setScoresA] = useState(null);
  const [scoresB, setScoresB] = useState(null);
  const [factCheckA, setFactCheckA] = useState(null);
  const [factCheckB, setFactCheckB] = useState(null);
  const [factCheckLoadingA, setFactCheckLoadingA] = useState(false);
  const [factCheckLoadingB, setFactCheckLoadingB] = useState(false);
  const [reactionSide, setReactionSide] = useState(null);
  const [showReaction, setShowReaction] = useState(false);

  // Timer
  const [timerActive, setTimerActive] = useState(false);
  const [timerExpired, setTimerExpired] = useState(false);

  // Session stats
  const [sessionStats, setSessionStats] = useState({ total: 0, forWins: 0, againstWins: 0, ties: 0 });

  // Toast
  const [toast, setToast] = useState(null);

  // AI vs AI state
  const [round, setRound] = useState(1);
  const [currentRound, setCurrentRound] = useState(null);
  const [prevA, setPrevA] = useState("");
  const [prevB, setPrevB] = useState("");
  const [debateLog, setDebateLog] = useState([]);
  const [typedA, setTypedA] = useState("");
  const [typedB, setTypedB] = useState("");
  const [typingA, setTypingA] = useState(false);
  const [typingB, setTypingB] = useState(false);
  const [speakingA, setSpeakingA] = useState(false);
  const [speakingB, setSpeakingB] = useState(false);

  // AI vs User state
  const [userArgument, setUserArgument] = useState("");
  const [userRound, setUserRound] = useState(0);
  const [userDebateLog, setUserDebateLog] = useState([]);
  const [aiReply, setAiReply] = useState("");
  const [prevAiArgument, setPrevAiArgument] = useState("");
  const [aiTyping, setAiTyping] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [currentUserRoundInput, setCurrentUserRoundInput] = useState("");

  // Shared
  const [loading, setLoading] = useState(false);
  const [verdict, setVerdict] = useState("");
  const [verdictLoading, setVerdictLoading] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [votes, setVotes] = useState({ for: 0, against: 0 });

  const intervalRef = useRef(null);
  const stageRef = useRef(null);
  const { speak, cancel } = useTTS();

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "m" || e.key === "M") setVoiceMuted(v => !v);
      if (e.key === "l" || e.key === "L") setShowLog(v => !v);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (stageRef.current && (currentRound || userRound > 0)) {
      setTimeout(() => stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }
  }, [currentRound, userRound]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  // ── Voice input ─────────────────────────────────────────────────────────────
  const startListening = (setter) => {
    if (!recognition) return;
    setListening(true);
    recognition.start();
    recognition.onresult = (e) => { setter(e.results[0][0].transcript); setListening(false); };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
  };

  // ── Typewriter ──────────────────────────────────────────────────────────────
  const typeText = (text, setText, setIsTyping, onDone, speed = 18) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    let i = 0;
    setText("");
    setIsTyping(true);
    intervalRef.current = setInterval(() => {
      if (i < text.length) { setText(p => p + text[i]); i++; }
      else {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setText(text);
        setIsTyping(false);
        onDone?.();
      }
    }, speed);
  };

  const speakThenType = (text, personaKey, setTyped, setIsTyping, setSpeaking, onDone) => {
    if (voiceMuted) { typeText(text, setTyped, setIsTyping, onDone); return; }
    setSpeaking(true);
    typeText(text, setTyped, setIsTyping, () => {});
    speak(text, personaKey, () => setSpeaking(true), () => { setSpeaking(false); onDone?.(); });
  };

  // ── Score argument ──────────────────────────────────────────────────────────
  const scoreArgument = async (argument, side, setter) => {
    if (!argument) return;
    try {
      const res = await fetch("http://localhost:5000/debate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, mode: "score", argument, side }),
      });
      const data = await res.json();
      setter(data.scores);
    } catch (_) {}
  };

  // ── Fact check ──────────────────────────────────────────────────────────────
  const handleFactCheck = async (argument, side) => {
    const setLoading = side === "for" ? setFactCheckLoadingA : setFactCheckLoadingB;
    const setResult = side === "for" ? setFactCheckA : setFactCheckB;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("http://localhost:5000/debate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, mode: "fact_check", argument }),
      });
      const data = await res.json();
      setResult(data.result);
    } catch (_) { setResult("Could not fact-check."); }
    setLoading(false);
  };

  // ── Reset ───────────────────────────────────────────────────────────────────
  const resetAll = () => {
    cancel();
    if (intervalRef.current) clearInterval(intervalRef.current);
    setCurrentRound(null); setRound(1);
    setPrevA(""); setPrevB("");
    setDebateLog([]); setTypedA(""); setTypedB("");
    setTypingA(false); setTypingB(false);
    setSpeakingA(false); setSpeakingB(false);
    setUserRound(0); setUserDebateLog([]);
    setAiReply(""); setPrevAiArgument("");
    setAiTyping(false); setAiSpeaking(false);
    setUserArgument(""); setCurrentUserRoundInput("");
    setVerdict(""); setVerdictLoading(false); setLoading(false);
    setVotes({ for: 0, against: 0 });
    setScoresA(null); setScoresB(null);
    setFactCheckA(null); setFactCheckB(null);
    setTimerActive(false); setTimerExpired(false);
    setShowLog(false); setShowReaction(false);
  };

  // ── Fetch AI vs AI round ────────────────────────────────────────────────────
  const fetchRound = async (roundNum, pA, pB, log) => {
    setLoading(true);
    setTypedA(""); setTypedB("");
    setCurrentRound(null);
    setScoresA(null); setScoresB(null);
    setFactCheckA(null); setFactCheckB(null);
    cancel();

    const res = await fetch("http://localhost:5000/debate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, mode: "ai_vs_ai", round: roundNum, totalRounds, prevA: pA, prevB: pB, personaA, personaB, debateStyle }),
    });
    const data = await res.json();
    setCurrentRound({ A: data.A, B: data.B });
    setLoading(false);
    setTimerActive(true);

    const newLog = [...log, { A: data.A, B: data.B }];
    setDebateLog(newLog);

    speakThenType(data.A, personaA, setTypedA, setTypingA, setSpeakingA, () => {
      setPrevA(data.A);
      scoreArgument(data.A, "for", setScoresA);
      // Trigger reaction
      setReactionSide("for"); setShowReaction(true);
      setTimeout(() => setShowReaction(false), 2000);

      speakThenType(data.B, personaB, setTypedB, setTypingB, setSpeakingB, () => {
        setPrevB(data.B);
        scoreArgument(data.B, "against", setScoresB);
        setReactionSide("against"); setShowReaction(true);
        setTimeout(() => setShowReaction(false), 2000);

        if (roundNum >= totalRounds) {
          setTimerActive(false);
          fetchVerdict(newLog, "ai_vs_ai");
        }
      });
    });
  };

  // ── Fetch verdict ───────────────────────────────────────────────────────────
  const fetchVerdict = async (log, debateMode) => {
    setVerdictLoading(true);
    try {
      const res = await fetch("http://localhost:5000/debate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, mode: "verdict", debateLog: log, debateMode, personaA, personaB, debateStyle }),
      });
      const data = await res.json();
      setVerdict(data.verdict || "");
      // Update session stats
      const vt = data.verdict?.toLowerCase() || "";
      setSessionStats(s => {
        const total = s.total + 1;
        const forWins = s.forWins + (vt.includes("for") && !vt.includes("against") ? 1 : 0);
        const againstWins = s.againstWins + (vt.includes("against") && !vt.includes("for") ? 1 : 0);
        const ties = s.ties + (total - s.total - forWins + s.forWins - againstWins + s.againstWins);
        return { total, forWins, againstWins, ties };
      });
    } catch (e) {
      setVerdict("Could not generate verdict.");
    }
    setVerdictLoading(false);
  };

  // ── Start AI vs AI ──────────────────────────────────────────────────────────
  const startAiVsAi = () => {
    if (!topic.trim()) return;
    resetAll();
    setTimeout(() => { setRound(1); fetchRound(1, "", "", []); }, 50);
  };

  // ── Next round ──────────────────────────────────────────────────────────────
  const nextRound = () => {
    const next = round + 1;
    setRound(next);
    setTimerActive(false);
    fetchRound(next, prevA, prevB, debateLog);
  };

  // ── Start AI vs User ─────────────────────────────────────────────────────────
  const startAiVsUser = async () => {
    if (!topic.trim() || !userArgument.trim()) return;
    resetAll();
    setLoading(true);

    const res = await fetch("http://localhost:5000/debate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, mode: "ai_vs_user", userSide, userArgument, round: 1, totalRounds, prevAiArgument: "", debateStyle }),
    });
    const data = await res.json();

    setUserRound(1);
    setLoading(false);

    const newLog = [{ user: userArgument, ai: data.reply }];
    setUserDebateLog(newLog);
    setPrevAiArgument(data.reply);
    setAiReply(data.reply);
    setCurrentUserRoundInput("");

    if (!voiceMuted) {
      setAiSpeaking(true); setAiTyping(true);
      typeText(data.reply, setAiReply, setAiTyping, () => {});
      speak(data.reply, personaB, () => setAiSpeaking(true), () => {
        setAiSpeaking(false);
        if (1 >= totalRounds) fetchVerdict(newLog, "ai_vs_user");
      });
    } else {
      setAiTyping(true);
      typeText(data.reply, setAiReply, setAiTyping, () => {
        if (1 >= totalRounds) fetchVerdict(newLog, "ai_vs_user");
      });
    }
  };

  // ── Next User round ──────────────────────────────────────────────────────────
  const submitUserNextRound = async () => {
    const nextRoundNum = userRound + 1;
    const userInput = currentUserRoundInput.trim();
    if (!userInput) return;

    setLoading(true);
    setCurrentUserRoundInput("");
    setAiReply("");

    const res = await fetch("http://localhost:5000/debate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, mode: "ai_vs_user", userSide, userArgument: userInput, round: nextRoundNum, totalRounds, prevAiArgument, debateStyle }),
    });
    const data = await res.json();
    setLoading(false);
    setUserRound(nextRoundNum);

    const newLog = [...userDebateLog, { user: userInput, ai: data.reply }];
    setUserDebateLog(newLog);
    setPrevAiArgument(data.reply);
    setAiReply(data.reply);

    if (!voiceMuted) {
      setAiSpeaking(true); setAiTyping(true);
      typeText(data.reply, setAiReply, setAiTyping, () => {});
      speak(data.reply, personaB, () => setAiSpeaking(true), () => {
        setAiSpeaking(false);
        if (nextRoundNum >= totalRounds) fetchVerdict(newLog, "ai_vs_user");
      });
    } else {
      setAiTyping(true);
      typeText(data.reply, setAiReply, setAiTyping, () => {
        if (nextRoundNum >= totalRounds) fetchVerdict(newLog, "ai_vs_user");
      });
    }
  };

  // ── Copy transcript ──────────────────────────────────────────────────────────
  const copyTranscript = () => {
    const log = mode === "ai_vs_ai" ? debateLog : userDebateLog;
    const text = buildTranscriptText({ topic, debateLog: log, mode, personaA, personaB });
    navigator.clipboard?.writeText(text).then(() => showToast("📋 Transcript copied!"));
  };

  // ── Derived ──────────────────────────────────────────────────────────────────
  const isAiBusy = typingA || typingB || speakingA || speakingB;
  const isUserAiBusy = aiTyping || aiSpeaking || loading;
  const aiVsAiDone = round >= totalRounds && !isAiBusy && currentRound?.B;
  const userDebateDone = userRound >= totalRounds;
  const aiSide = userSide === "for" ? "against" : "for";

  const startDebate = () => { if (mode === "ai_vs_ai") startAiVsAi(); else startAiVsUser(); };

  const scoreDiff = votes.for - votes.against;
  const winnerLabel = scoreDiff > 0 ? "FOR WINS THE CROWD! 🏆" : scoreDiff < 0 ? "AGAINST WINS THE CROWD! 🏆" : "IT'S A TIE! 🤝";
  const winnerClass = scoreDiff > 0 ? "for" : scoreDiff < 0 ? "against" : "tie";
  const pipWidth = `${Math.floor(100 / totalRounds)}px`;

  const filteredTopics = topicCategory ? TOPIC_CATEGORIES[topicCategory] : TOPICS;

  return (
    <>
      <style>{STYLES}</style>
      {toast && <div className="copy-toast">{toast}</div>}
      <div className="root">

        {/* HEADER */}
        <header className="hdr">
          <div className="hdr-badge">Powered by Ollama · Local AI · Enhanced</div>
          <h1>DEBATE ARENA</h1>
          <p>AI-powered arguments, human-grade drama. <span className="kbd">M</span> mute · <span className="kbd">L</span> log</p>
        </header>

        {/* SESSION STATS */}
        <SessionStats stats={sessionStats} />

        {/* SETUP */}
        <div className="card">
          <span className="clabel">Topic</span>
          {/* Category pills */}
          <div className="topic-cats">
            {Object.keys(TOPIC_CATEGORIES).map(cat => (
              <span key={cat}
                className={cls("cat-pill", topicCategory === cat && "act")}
                onClick={() => setTopicCategory(topicCategory === cat ? null : cat)}>
                {cat}
              </span>
            ))}
          </div>
          <div className="topic-row">
            <input
              className="topic-input"
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="Enter a debate topic or pick a category above…"
              onKeyDown={e => e.key === "Enter" && startDebate()}
            />
            <div className="ibtn" onClick={() => setTopic(filteredTopics[Math.floor(Math.random() * filteredTopics.length)])} title="Random topic">🎲</div>
            <div className={cls("ibtn", listening && "on")} onClick={() => startListening(setTopic)} title="Speak topic">
              {listening ? "⏹" : "🎤"}
            </div>
          </div>

          {/* Debate format */}
          <span className="clabel">
            Debate Format
            <span onClick={() => setShowStylePicker(v => !v)} style={{ marginLeft: 8, color: "var(--accent)", cursor: "pointer", fontSize: 10, fontWeight: 500 }}>
              {showStylePicker ? "▲ hide" : "▼ show"}
            </span>
          </span>
          {showStylePicker && (
            <div className="style-grid">
              {Object.entries(DEBATE_STYLES).map(([key, s]) => (
                <div key={key} className={cls("style-cell", debateStyle === key && "act")} onClick={() => setDebateStyle(key)}>
                  <div className="style-icon">{s.icon}</div>
                  <div className="style-name">{s.name}</div>
                  <div className="style-desc">{s.desc}</div>
                </div>
              ))}
            </div>
          )}

          <span className="clabel">Mode</span>
          <div className="tabs">
            <div className={cls("tab", mode === "ai_vs_ai" && "act")} onClick={() => setMode("ai_vs_ai")}>🤖 AI vs AI</div>
            <div className={cls("tab", mode === "ai_vs_user" && "act")} onClick={() => setMode("ai_vs_user")}>🧑 AI vs You</div>
          </div>

          <span className="clabel">Rounds</span>
          <div className="round-selector" style={{ marginBottom: 18 }}>
            {[1, 2, 3, 5].map(n => (
              <div key={n} className={cls("rslt", totalRounds === n && "act")} onClick={() => setTotalRounds(n)}>
                {n} {n === 1 ? "Round" : "Rounds"}
              </div>
            ))}
          </div>

          {mode === "ai_vs_ai" && (
            <div className="persona-cols">
              <PersonaGrid value={personaA} onChange={setPersonaA} side="for" />
              <PersonaGrid value={personaB} onChange={setPersonaB} side="against" />
            </div>
          )}

          {mode === "ai_vs_user" && (
            <>
              <span className="clabel">AI Persona (Arguing Against You)</span>
              <div style={{ marginBottom: 14 }}>
                <div className="pgrid">
                  {Object.entries(PERSONAS).map(([name, meta]) => (
                    <div key={name} className={cls("pcell", personaB === name && "sa")} onClick={() => setPersonaB(name)}>
                      <div className="pem">{meta.emoji}</div>
                      <div className="pname">{name}</div>
                      <div className="pdesc">{meta.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <span className="clabel">Your Side</span>
              <div className="side-row">
                <button className={cls("sbtn", userSide === "for" && "sf")} onClick={() => setUserSide("for")}>✅ I Support</button>
                <button className={cls("sbtn", userSide === "against" && "sa")} onClick={() => setUserSide("against")}>❌ I Oppose</button>
              </div>

              <span className="clabel">Your Opening Argument</span>
              <div style={{ position: "relative" }}>
                <textarea
                  className="dta"
                  placeholder="Type your opening argument… or use the mic 🎤"
                  value={userArgument}
                  onChange={e => setUserArgument(e.target.value)}
                />
                <div style={{ position: "absolute", bottom: 22, right: 10 }}>
                  <div className={cls("ibtn", listening && "on")} onClick={() => startListening(setUserArgument)} title="Speak">
                    {listening ? "⏹" : "🎤"}
                  </div>
                </div>
              </div>
            </>
          )}

          <button className="start-btn" onClick={startDebate}
            disabled={loading || !topic.trim() || (mode === "ai_vs_user" && !userArgument.trim())}>
            {loading ? "LOADING…" : "START DEBATE"}
          </button>
        </div>

        {/* LOADING */}
        {loading && !currentRound && userRound === 0 && (
          <div className="loading">
            <div className="dots"><span>●</span><span>●</span><span>●</span></div>
            <p style={{ marginTop: 12, fontSize: 13, color: "var(--muted)" }}>Preparing the debaters…</p>
          </div>
        )}

        {/* ═══ AI VS AI STAGE ═══ */}
        {mode === "ai_vs_ai" && currentRound && (
          <div className="stage-wrap" ref={stageRef}>

            <div className="stage-header">
              <div className="round-tag">ROUND {round} / {totalRounds}</div>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div className="pips">
                  {Array.from({ length: totalRounds }).map((_, i) => (
                    <div key={i} className={cls("pip", i < round && "done")} style={{ width: pipWidth }} />
                  ))}
                </div>
                <RoundTimer active={timerActive} seconds={90} onExpire={() => { setTimerExpired(true); setTimerActive(false); }} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="reset-btn" onClick={copyTranscript} title="Copy transcript">📋</button>
                <button className="reset-btn" onClick={resetAll}>↩ Reset</button>
              </div>
            </div>

            {/* Format badge */}
            {debateStyle !== "standard" && (
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "4px 12px", borderRadius: 100, marginBottom: 12,
                background: "var(--accent-dim)", border: "1px solid rgba(79,127,255,0.25)",
                fontSize: 11, color: "var(--accent)", fontWeight: 600,
              }}>
                {DEBATE_STYLES[debateStyle].icon} {DEBATE_STYLES[debateStyle].name} Format
              </div>
            )}

            <ScoreBoard scores={votes} onVote={(side) => setVotes(v => ({ ...v, [side]: v[side] + 1 }))} votingEnabled={!isAiBusy} />

            {/* Stage with reactions */}
            <div style={{ position: "relative" }}>
              {showReaction && <AudienceReaction side={reactionSide} />}
              <div className="stage">
                <Debater
                  side="for" persona={personaA} text={typedA}
                  isTyping={typingA} isSpeaking={speakingA}
                  scores={scoresA}
                  onFactCheck={handleFactCheck}
                  factCheck={factCheckA}
                  factCheckLoading={factCheckLoadingA}
                />
                <div className="vs-center">
                  <div className="vs-label">VS</div>
                  <div className="floor-line" />
                </div>
                <Debater
                  side="against" persona={personaB} text={typedB}
                  isTyping={typingB} isSpeaking={speakingB}
                  scores={scoresB}
                  onFactCheck={handleFactCheck}
                  factCheck={factCheckB}
                  factCheckLoading={factCheckLoadingB}
                />
              </div>
            </div>
            <div className="stage-floor" />

            {timerExpired && !aiVsAiDone && (
              <div style={{ textAlign: "center", padding: "8px 0", fontSize: 12, color: "#fbbf24" }}>
                ⏰ Time's up for this round — continue when ready
              </div>
            )}

            {aiVsAiDone && (votes.for + votes.against) > 0 && (
              <div className={cls("winner-banner", winnerClass)}>{winnerLabel}</div>
            )}

            {(verdictLoading || verdict) && (
              <div className="verdict-box">
                <div className="verdict-title">⚖️ AI JUDGE VERDICT</div>
                {verdictLoading
                  ? <div className="verdict-loading">The judge is deliberating… <span className="cursor" /></div>
                  : <div className="verdict-text">{verdict}</div>
                }
              </div>
            )}

            <div className="actions">
              {currentRound.B && round < totalRounds && (
                <button className="next-btn primary" onClick={nextRound} disabled={isAiBusy || loading}>
                  {loading ? "Generating…" : `Next Round (${round + 1}/${totalRounds}) →`}
                </button>
              )}
              <button className={cls("icon-btn", voiceMuted && "active")} onClick={() => { setVoiceMuted(v => !v); if (!voiceMuted) cancel(); }}>
                {voiceMuted ? "🔇" : "🔊"}
              </button>
              <button className="icon-btn" onClick={() => setShowLog(v => !v)} title="Toggle transcript (L)">📄</button>
              <button className="icon-btn" onClick={copyTranscript} title="Copy transcript">📋</button>
            </div>

            {showLog && debateLog.length > 0 && (
              <div className="log-wrap">
                <div className="log-title">📜 Debate Transcript</div>
                {debateLog.map((r, i) => (
                  <div key={i} className="log-round">
                    <div className="log-round-num">ROUND {i + 1}</div>
                    <div className="log-entry"><span className="for">✅ {personaA}:</span>{r.A}</div>
                    <div className="log-entry"><span className="ag">❌ {personaB}:</span>{r.B}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══ AI VS USER STAGE ═══ */}
        {mode === "ai_vs_user" && userRound > 0 && (
          <div className="user-stage card" ref={stageRef}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ fontFamily: "var(--font-d)", fontSize: 26, letterSpacing: "0.06em" }}>
                ROUND {userRound} / {totalRounds}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <div className="pips">
                  {Array.from({ length: totalRounds }).map((_, i) => (
                    <div key={i} className={cls("pip", i < userRound && "done")} style={{ width: 24 }} />
                  ))}
                </div>
                <button className="reset-btn" onClick={copyTranscript}>📋</button>
                <button className="reset-btn" onClick={resetAll}>↩ Reset</button>
              </div>
            </div>

            {debateStyle !== "standard" && (
              <div style={{
                display: "inline-flex", gap: 6, padding: "4px 12px", borderRadius: 100, marginBottom: 12,
                background: "var(--accent-dim)", border: "1px solid rgba(79,127,255,0.25)",
                fontSize: 11, color: "var(--accent)", fontWeight: 600,
              }}>
                {DEBATE_STYLES[debateStyle].icon} {DEBATE_STYLES[debateStyle].name} Format
              </div>
            )}

            {userDebateLog.map((entry, i) => (
              <div key={i} style={{ marginBottom: 16 }}>
                <div className="user-round-header">ROUND {i + 1}</div>
                <div className="bubble" style={{
                  borderLeft: userSide === "for" ? "3px solid var(--for)" : "3px solid var(--against)",
                  borderRadius: "4px 14px 14px 14px", marginBottom: 10,
                }}>
                  <div className="bspeaker" style={{ color: userSide === "for" ? "var(--for)" : "var(--against)" }}>
                    {userSide === "for" ? "✅ FOR" : "❌ AGAINST"}
                    <span className="bpersona">👤 You</span>
                  </div>
                  <div className="btext">{entry.user}</div>
                </div>
                {i === userDebateLog.length - 1 ? (
                  <div className="bubble" style={{
                    borderRight: aiSide === "for" ? "3px solid var(--for)" : "3px solid var(--against)",
                    borderRadius: "14px 4px 14px 14px",
                    background: aiSpeaking ? (aiSide === "for" ? "rgba(34,217,122,0.04)" : "rgba(245,68,90,0.04)") : undefined,
                  }}>
                    <div className="bspeaker" style={{ color: aiSide === "for" ? "var(--for)" : "var(--against)" }}>
                      {aiSide === "for" ? "✅ FOR" : "❌ AGAINST"}
                      <span className="bpersona">{PERSONAS[personaB]?.emoji} {personaB} (AI)</span>
                      {aiSpeaking && <SoundWave color={aiSide === "for" ? "var(--for)" : "var(--against)"} />}
                    </div>
                    <div className="btext">{aiReply}{aiTyping && <span className="cursor" />}</div>
                  </div>
                ) : (
                  <div className="bubble" style={{
                    borderRight: aiSide === "for" ? "3px solid var(--for)" : "3px solid var(--against)",
                    borderRadius: "14px 4px 14px 14px",
                  }}>
                    <div className="bspeaker" style={{ color: aiSide === "for" ? "var(--for)" : "var(--against)" }}>
                      {aiSide === "for" ? "✅ FOR" : "❌ AGAINST"}
                      <span className="bpersona">{PERSONAS[personaB]?.emoji} {personaB} (AI)</span>
                    </div>
                    <div className="btext">{entry.ai}</div>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="loading" style={{ padding: "20px 0" }}>
                <div className="dots"><span>●</span><span>●</span><span>●</span></div>
                <p style={{ marginTop: 8, fontSize: 13, color: "var(--muted)" }}>AI is formulating a response…</p>
              </div>
            )}

            {(verdictLoading || verdict) && userDebateDone && (
              <div className="verdict-box" style={{ marginTop: 16 }}>
                <div className="verdict-title">⚖️ AI JUDGE VERDICT</div>
                {verdictLoading
                  ? <div className="verdict-loading">The judge is deliberating… <span className="cursor" /></div>
                  : <div className="verdict-text">{verdict}</div>
                }
              </div>
            )}

            {!userDebateDone && !isUserAiBusy && (
              <div className="user-input-row">
                <div className="user-round-header">YOUR ROUND {userRound + 1} ARGUMENT</div>
                <div style={{ position: "relative" }}>
                  <textarea
                    className="dta"
                    placeholder={`Round ${userRound + 1}: Continue your argument or rebut the AI…`}
                    value={currentUserRoundInput}
                    onChange={e => setCurrentUserRoundInput(e.target.value)}
                    style={{ marginBottom: 0 }}
                  />
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <div className={cls("ibtn", listening && "on")} onClick={() => startListening(setCurrentUserRoundInput)}>
                    {listening ? "⏹" : "🎤"}
                  </div>
                  <button
                    className="next-btn primary"
                    onClick={submitUserNextRound}
                    disabled={!currentUserRoundInput.trim() || isUserAiBusy}
                    style={{ flex: 1 }}
                  >
                    Submit Round {userRound + 1} →
                  </button>
                  <button className={cls("icon-btn", voiceMuted && "active")} onClick={() => { setVoiceMuted(v => !v); if (!voiceMuted) cancel(); }}>
                    {voiceMuted ? "🔇" : "🔊"}
                  </button>
                </div>
              </div>
              
            )}

            <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
              <button className="icon-btn" style={{ flex: 1 }} onClick={() => setShowLog(v => !v)}>
                {showLog ? "▲ Hide Transcript" : "▼ Show Full Transcript"}
              </button>
              <button className="icon-btn" onClick={copyTranscript}>📋</button>
              <button className={cls("icon-btn", voiceMuted && "active")} onClick={() => { setVoiceMuted(v => !v); if (!voiceMuted) cancel(); }}>
                {voiceMuted ? "🔇" : "🔊"}
              </button>
            </div>

            {showLog && userDebateLog.length > 0 && (
              <div className="log-wrap">
                <div className="log-title">📜 Full Transcript</div>
                {userDebateLog.map((r, i) => (
                  <div key={i} className="log-round">
                    <div className="log-round-num">ROUND {i + 1}</div>
                    <div className="log-entry"><span className={userSide === "for" ? "for" : "ag"}>👤 You ({userSide}):</span>{r.user}</div>
                    <div className="log-entry"><span className={aiSide === "for" ? "for" : "ag"}>🤖 AI ({aiSide}):</span>{r.ai}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}