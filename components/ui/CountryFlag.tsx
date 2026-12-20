import type { CSSProperties } from "react";

type CountryFlagProps = {
  country: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * Crisp inline SVG country flags. Avoids Windows Chrome/Edge Unicode flag
 * emoji bugs (which render "IN", "AU", "ZA" letters instead of flags).
 */
export function CountryFlag({ country, size = 18, className, style }: CountryFlagProps) {
  const height = Math.round(size * 0.68);
  const common = {
    width: size,
    height,
    viewBox: "0 0 24 16",
    className,
    style: {
      display: "inline-block",
      flexShrink: 0,
      borderRadius: 3,
      overflow: "hidden",
      boxShadow: "0 1px 3px rgba(0,0,0,0.45), inset 0 0 0 0.5px rgba(255,255,255,0.22)",
      verticalAlign: "middle",
      ...style,
    } as CSSProperties,
    role: "img" as const,
    "aria-label": `${country} flag`,
  };

  switch (country.trim().toLowerCase()) {
    case "indian":
    case "india":
      return (
        <svg {...common}>
          <rect width="24" height="5.34" fill="#FF9933" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#138808" />
          <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.65" />
          <circle cx="12" cy="8" r="0.55" fill="#000080" />
        </svg>
      );
    case "australia":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#00008B" />
          <path d="M0 0 L12 8 M12 0 L0 8" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M0 0 L12 8 M12 0 L0 8" stroke="#CC142B" strokeWidth="0.9" />
          <path d="M6 0 V8 M0 4 H12" stroke="#FFFFFF" strokeWidth="2.6" />
          <path d="M6 0 V8 M0 4 H12" stroke="#CC142B" strokeWidth="1.2" />
          <circle cx="6" cy="12" r="1.4" fill="#FFFFFF" />
          <circle cx="18" cy="4.2" r="0.85" fill="#FFFFFF" />
          <circle cx="15.8" cy="7.8" r="0.85" fill="#FFFFFF" />
          <circle cx="20.4" cy="7.2" r="0.85" fill="#FFFFFF" />
          <circle cx="18.2" cy="12" r="1" fill="#FFFFFF" />
        </svg>
      );
    case "england":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect x="10" width="4" height="16" fill="#CE1124" />
          <rect y="6" width="24" height="4" fill="#CE1124" />
        </svg>
      );
    case "south africa":
      return (
        <svg {...common}>
          <rect width="24" height="8" fill="#E03C31" />
          <rect y="8" width="24" height="8" fill="#001489" />
          <path d="M0 0 L11 8 L0 16" fill="#000000" />
          <path d="M0 0 L11 8 H24 M0 16 L11 8" fill="none" stroke="#FFFFFF" strokeWidth="3.8" />
          <path d="M0 0 L11 8 H24 M0 16 L11 8" fill="none" stroke="#007749" strokeWidth="2.5" />
          <path d="M0 2.5 L7.2 8 L0 13.5" fill="none" stroke="#FFB81C" strokeWidth="1.2" />
        </svg>
      );
    case "new zealand":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#00247D" />
          <path d="M0 0 L12 8 M12 0 L0 8" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M0 0 L12 8 M12 0 L0 8" stroke="#CC142B" strokeWidth="0.9" />
          <path d="M6 0 V8 M0 4 H12" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M6 0 V8 M0 4 H12" stroke="#CC142B" strokeWidth="1.1" />
          <circle cx="18" cy="4" r="1" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.4" />
          <circle cx="16" cy="7.5" r="0.95" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.4" />
          <circle cx="20.4" cy="7" r="0.95" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.4" />
          <circle cx="18.2" cy="12" r="1.1" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.4" />
        </svg>
      );
    case "west indies":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#7B0041" />
          <ellipse cx="12" cy="9.5" rx="7" ry="4" fill="#00A651" />
          <rect x="11.3" y="4" width="1.4" height="6" fill="#FCD116" />
          <path d="M12 4 C9 2.2 7 3.8 6.8 5.2 C9 4.5 10.6 4.7 12 4 Z" fill="#FCD116" />
          <path d="M12 4 C15 2.2 17 3.8 17.2 5.2 C15 4.5 13.4 4.7 12 4 Z" fill="#FCD116" />
          <circle cx="12" cy="12.2" r="1.3" fill="#FFFFFF" />
        </svg>
      );
    case "pakistan":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#01411C" />
          <rect width="6" height="16" fill="#FFFFFF" />
          <circle cx="15.2" cy="8" r="4.2" fill="#FFFFFF" />
          <circle cx="16.6" cy="7.2" r="3.6" fill="#01411C" />
          <polygon points="18.2,4.4 18.7,5.8 20.1,5.8 19,6.7 19.4,8 18.2,7.2 17,8 17.4,6.7 16.3,5.8 17.7,5.8" fill="#FFFFFF" />
        </svg>
      );
    case "afghanistan":
      return (
        <svg {...common}>
          <rect width="8" height="16" fill="#000000" />
          <rect x="8" width="8" height="16" fill="#D32011" />
          <rect x="16" width="8" height="16" fill="#007A36" />
          <circle cx="12" cy="8" r="2.6" fill="none" stroke="#FFFFFF" strokeWidth="0.8" />
        </svg>
      );
    case "sri lanka":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#FFBE29" />
          <rect x="1.5" y="1.5" width="3.5" height="13" fill="#00534E" />
          <rect x="5" y="1.5" width="3.5" height="13" fill="#EB7400" />
          <rect x="9.5" y="1.5" width="13" height="13" fill="#8D153A" />
          <circle cx="16" cy="8" r="3" fill="#FFBE29" opacity="0.85" />
        </svg>
      );
    case "bangladesh":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#006A4E" />
          <circle cx="10.5" cy="8" r="4.4" fill="#F42A41" />
        </svg>
      );
    case "zimbabwe":
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#006400" />
          <rect y="2.3" width="24" height="2.3" fill="#FFD200" />
          <rect y="4.6" width="24" height="2.3" fill="#D40000" />
          <rect y="6.9" width="24" height="2.2" fill="#000000" />
          <rect y="9.1" width="24" height="2.3" fill="#D40000" />
          <rect y="11.4" width="24" height="2.3" fill="#FFD200" />
          <polygon points="0,0 10,8 0,16" fill="#FFFFFF" stroke="#000000" strokeWidth="0.7" />
          <polygon points="3.5,5.6 4.2,7.3 6,7.3 4.5,8.4 5.1,10.1 3.5,9 1.9,10.1 2.5,8.4 1,7.3 2.8,7.3" fill="#D40000" />
        </svg>
      );
    case "ireland":
      return (
        <svg {...common}>
          <rect width="8" height="16" fill="#169B62" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#FF883E" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect width="24" height="16" fill="#1E3A8A" />
          <circle cx="12" cy="8" r="4" fill="#F5C542" />
        </svg>
      );
  }
}

export function countryShortCode(country: string): string {
  switch (country.trim().toLowerCase()) {
    case "indian":
    case "india":
      return "IND";
    case "australia":
      return "AUS";
    case "england":
      return "ENG";
    case "south africa":
      return "SA";
    case "new zealand":
      return "NZ";
    case "west indies":
      return "WI";
    case "pakistan":
      return "PAK";
    case "afghanistan":
      return "AFG";
    case "sri lanka":
      return "SL";
    case "bangladesh":
      return "BAN";
    case "zimbabwe":
      return "ZIM";
    case "ireland":
      return "IRE";
    default:
      return country.slice(0, 3).toUpperCase();
  }
}
