import type { CSSProperties } from "react";
import { COLOR_META, type Color } from "@/lib/identities";
export function Mana({
  color,
  size = 24,
}: {
  color: Color | "C";
  size?: number;
}) {
  const name = color === "C" ? "Incoloro" : COLOR_META[color].name;
  return (
    <span
      className={`mana mana-${color}`}
      style={{ "--mana-size": `${size}px` } as CSSProperties}
      title={name}
      aria-label={name}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
        {color === "W" && (
          <>
            <circle cx="16" cy="16" r="5.4" />
            {Array.from({ length: 8 }, (_, i) => (
              <path
                key={i}
                d="M14.5 3.5 16 7.6 17.5 3.5 16 1.5Z"
                transform={`rotate(${i * 45} 16 16)`}
              />
            ))}
          </>
        )}
        {color === "U" && (
          <path d="M17.7 3C16 9 7 13.8 7 20.5a9 9 0 0 0 18 0c0-5-4-9.5-7.3-17.5ZM12 20c-1 3 1 5 4 6-4.2.5-6.5-2.7-4-6Z" />
        )}
        {color === "B" && (
          <>
            <path d="M16 5C8.9 5 5 10 5 16c0 4 2.6 6.1 6 7v4h3v-4h4v4h3v-4c3.4-.9 6-3 6-7 0-6-3.9-11-11-11Zm-5 14a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm10 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
            <path d="m16 18-2 4h4Z" />
          </>
        )}
        {color === "R" && (
          <path d="M18 2c1 8-9 8-6 15-4-2-4-5-4-5-7 10 0 17 8 17 9 0 13-8 9-15 0 5-3 5-3 5 3-8-5-10-4-17Zm-1 25c-5 0-6-6-1-10-1 5 6 7 1 10Z" />
        )}
        {color === "G" && (
          <>
            <path d="M17.6 26h-3.2l.9-8.5-5 3.4-.9-1.5 5.8-5.1L15 8h2l-.2 6.3 5.8 5.1-.9 1.5-5-3.4Z" />
            <circle cx="11" cy="12" r="5" />
            <circle cx="20" cy="12" r="5" />
            <circle cx="16" cy="7" r="5" />
            <circle cx="8" cy="16" r="4" />
            <circle cx="24" cy="16" r="4" />
          </>
        )}
        {color === "C" && (
          <path
            fillRule="evenodd"
            d="m16 3 13 13-13 13L3 16Zm0 5.5L8.5 16l7.5 7.5 7.5-7.5Z"
          />
        )}
      </svg>
    </span>
  );
}
export function ManaRow({
  colors,
  size = 22,
}: {
  colors: Color[];
  size?: number;
}) {
  return (
    <span className="mana-row">
      {colors.length ? (
        colors.map((color) => <Mana key={color} color={color} size={size} />)
      ) : (
        <Mana color="C" size={size} />
      )}
    </span>
  );
}
