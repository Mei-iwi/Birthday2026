/* =========================================================================
   TẠO ẢNH MINH HỌA ANIME PASTEL HỒNG BẰNG SVG DATA URI (OFFLINE 100%)
   ========================================================================= */

const PALETTES = [
  { bg1: "#ffd6e4", bg2: "#fff0f5", hair: "#ff8fab", dress: "#fb6f92" },
  { bg1: "#ffe5ec", bg2: "#ffc2d1", hair: "#b5838d", dress: "#e63956" },
  { bg1: "#fde2e4", bg2: "#fad2e1", hair: "#ff9ebb", dress: "#ff758f" },
  { bg1: "#fff1f6", bg2: "#ffd1dc", hair: "#c98bb9", dress: "#f28482" },
  { bg1: "#ffe6ee", bg2: "#ffb3c6", hair: "#ff7096", dress: "#e56b6f" },
  { bg1: "#fce4ec", bg2: "#f8bbd0", hair: "#9d6b84", dress: "#ec407a" },
  { bg1: "#fff0f3", bg2: "#ffccd5", hair: "#ff85a1", dress: "#ff4d6d" },
  { bg1: "#ffe8f0", bg2: "#ffc8dd", hair: "#a6758c", dress: "#e63956" }
];

export function createCutePastelArtwork(themeIndex = 0) {
  const p = PALETTES[themeIndex % PALETTES.length];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
      <defs>
        <linearGradient id="g${themeIndex}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${p.bg1}"/>
          <stop offset="100%" stop-color="${p.bg2}"/>
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#g${themeIndex})"/>
      <circle cx="48" cy="54" r="22" fill="#ffffff" opacity="0.45"/>
      <circle cx="248" cy="64" r="16" fill="#ffffff" opacity="0.5"/>
      <circle cx="230" cy="235" r="26" fill="#ffffff" opacity="0.35"/>
      <circle cx="62" cy="215" r="14" fill="#ffb6c1" opacity="0.45"/>
      <path d="M55 110 L58 118 L66 121 L58 124 L55 132 L52 124 L44 121 L52 118 Z" fill="#ffffff" opacity="0.85"/>
      <path d="M242 135 L245 142 L252 145 L245 148 L242 155 L239 148 L232 145 L239 142 Z" fill="#ffffff" opacity="0.9"/>
      <ellipse cx="150" cy="148" rx="64" ry="70" fill="${p.hair}"/>
      <path d="M98 280 C98 220, 202 220, 202 280 Z" fill="${p.dress}"/>
      <path d="M126 226 Q150 245 174 226 L168 248 Q150 258 132 248 Z" fill="#ffffff" opacity="0.9"/>
      <rect x="139" y="196" width="22" height="28" rx="10" fill="#ffe5d9"/>
      <circle cx="150" cy="146" r="50" fill="#ffece1"/>
      <ellipse cx="122" cy="156" rx="10" ry="6" fill="#ff9ebb" opacity="0.65"/>
      <ellipse cx="178" cy="156" rx="10" ry="6" fill="#ff9ebb" opacity="0.65"/>
      <ellipse cx="131" cy="145" rx="7.5" ry="9.5" fill="#3a2630"/>
      <ellipse cx="169" cy="145" rx="7.5" ry="9.5" fill="#3a2630"/>
      <circle cx="128.5" cy="141.5" r="3.2" fill="#ffffff"/>
      <circle cx="166.5" cy="141.5" r="3.2" fill="#ffffff"/>
      <circle cx="133.5" cy="149" r="1.5" fill="#ffffff"/>
      <circle cx="171.5" cy="149" r="1.5" fill="#ffffff"/>
      <path d="M144 162 Q150 169 156 162" fill="none" stroke="#d46a7e" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M97 142 C100 94, 200 94, 203 142 C188 122, 168 118, 150 132 C132 118, 112 122, 97 142 Z" fill="${p.hair}"/>
      <polygon points="150,52 126,98 174,98" fill="#e63956"/>
      <circle cx="150" cy="50" r="8" fill="#ffcc33"/>
      <line x1="136" y1="82" x2="164" y2="82" stroke="#ffffff" stroke-width="3" opacity="0.8"/>
    </svg>
  `;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg.trim());
}
