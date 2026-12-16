import type { LanguageCode } from "@/lib/languages";

type LanguageFlagProps = {
  code: LanguageCode;
  className?: string;
};

export function LanguageFlag({ code, className = "" }: LanguageFlagProps) {
  const commonProps = {
    viewBox: "0 0 24 16",
    role: "img",
    "aria-label": `${code} flag`,
    className: `h-4 w-6 shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(15,23,42,0.12)] ${className}`,
  };

  if (code === "PL" || code === "CSB") {
    return (
      <svg {...commonProps}>
        {code === "PL" ? (
          <>
            <rect width="24" height="8" fill="#fff" />
            <rect y="8" width="24" height="8" fill="#dc143c" />
          </>
        ) : (
          <>
            <rect width="24" height="8" fill="#111" />
            <rect y="8" width="24" height="8" fill="#f5c518" />
          </>
        )}
      </svg>
    );
  }

  if (code === "EN") {
    return (
      <svg {...commonProps}>
        <rect width="24" height="16" fill="#fff" />
        <path
          d="M0 0h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24v1.23H0zm0 2.46h24V16H0z"
          fill="#b22234"
        />
        <rect width="10.2" height="8.62" fill="#3c3b6e" />
        <g fill="#fff">
          <circle cx="1.5" cy="1.3" r=".35" />
          <circle cx="3.5" cy="1.3" r=".35" />
          <circle cx="5.5" cy="1.3" r=".35" />
          <circle cx="7.5" cy="1.3" r=".35" />
          <circle cx="9" cy="1.3" r=".35" />
          <circle cx="2.5" cy="2.8" r=".35" />
          <circle cx="4.5" cy="2.8" r=".35" />
          <circle cx="6.5" cy="2.8" r=".35" />
          <circle cx="8.5" cy="2.8" r=".35" />
          <circle cx="1.5" cy="4.3" r=".35" />
          <circle cx="3.5" cy="4.3" r=".35" />
          <circle cx="5.5" cy="4.3" r=".35" />
          <circle cx="7.5" cy="4.3" r=".35" />
          <circle cx="9" cy="4.3" r=".35" />
          <circle cx="2.5" cy="5.8" r=".35" />
          <circle cx="4.5" cy="5.8" r=".35" />
          <circle cx="6.5" cy="5.8" r=".35" />
          <circle cx="8.5" cy="5.8" r=".35" />
          <circle cx="1.5" cy="7.3" r=".35" />
          <circle cx="3.5" cy="7.3" r=".35" />
          <circle cx="5.5" cy="7.3" r=".35" />
          <circle cx="7.5" cy="7.3" r=".35" />
          <circle cx="9" cy="7.3" r=".35" />
        </g>
      </svg>
    );
  }

  if (code === "UK") {
    return (
      <svg {...commonProps}>
        <rect width="24" height="8" fill="#0057b7" />
        <rect y="8" width="24" height="8" fill="#ffd700" />
      </svg>
    );
  }

  if (code === "DE") {
    return (
      <svg {...commonProps}>
        <rect width="24" height="5.34" fill="#111" />
        <rect y="5.34" width="24" height="5.33" fill="#dd0000" />
        <rect y="10.67" width="24" height="5.33" fill="#ffce00" />
      </svg>
    );
  }

  if (code === "ES") {
    return (
      <svg {...commonProps}>
        <rect width="24" height="4" fill="#aa151b" />
        <rect y="4" width="24" height="8" fill="#f1bf00" />
        <rect y="12" width="24" height="4" fill="#aa151b" />
      </svg>
    );
  }

  if (code === "FR") {
    return (
      <svg {...commonProps}>
        <rect width="8" height="16" fill="#0055a4" />
        <rect x="8" width="8" height="16" fill="#fff" />
        <rect x="16" width="8" height="16" fill="#ef4135" />
      </svg>
    );
  }

  if (code === "IT") {
    return (
      <svg {...commonProps}>
        <rect width="8" height="16" fill="#009246" />
        <rect x="8" width="8" height="16" fill="#fff" />
        <rect x="16" width="8" height="16" fill="#ce2b37" />
      </svg>
    );
  }

  if (code === "PT") {
    return (
      <svg {...commonProps}>
        <rect width="9" height="16" fill="#046a38" />
        <rect x="9" width="15" height="16" fill="#da291c" />
        <circle cx="9" cy="8" r="2.7" fill="#ffcc29" stroke="#fff" strokeWidth=".4" />
      </svg>
    );
  }

  if (code === "KO") {
    return (
      <svg {...commonProps}>
        <rect width="24" height="16" fill="#fff" />
        <circle cx="12" cy="8" r="3.4" fill="#cd2e3a" />
        <path d="M12 4.6a3.4 3.4 0 010 6.8 1.7 1.7 0 000-3.4 1.7 1.7 0 010-3.4z" fill="#0047a0" />
        <path d="M4 3l3-1M17 14l3-1M4 13l3 1M17 2l3 1" stroke="#111" strokeWidth="1" />
      </svg>
    );
  }

  if (code === "JA") {
    return (
      <svg {...commonProps}>
        <rect width="24" height="16" fill="#fff" />
        <circle cx="12" cy="8" r="4.3" fill="#bc002d" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <rect width="24" height="5.34" fill="#fff" />
      <rect y="5.34" width="24" height="5.33" fill="#0039a6" />
      <rect y="10.67" width="24" height="5.33" fill="#d52b1e" />
    </svg>
  );
}
