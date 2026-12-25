const STAR = "M10.00 1.60L12.29 7.44L18.56 7.82L13.71 11.81L15.29 17.88L10.00 14.50L4.71 17.88L6.29 11.81L1.44 7.82L7.71 7.44z";

export const oneDecimal = (n: number) => n.toFixed(1).replace(".", ",");

/** Five stars, filled to the exact note. Mirrored as a whole on Arabic pages. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex shrink-0 gap-0.5 rtl:-scale-x-100" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => {
        const part = Math.max(0, Math.min(1, value - i));
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
            <path d={STAR} className="opacity-25" />
            {part > 0 && <path d={STAR} style={part < 1 ? { clipPath: `inset(0 ${100 - part * 100}% 0 0)` } : undefined} />}
          </svg>
        );
      })}
    </span>
  );
}
