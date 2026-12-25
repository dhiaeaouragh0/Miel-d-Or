/** Cart icon: a small honey jar that fills up as the cart does. */
export function JarIcon({ level = 0, className = "" }: { level?: number; className?: string }) {
  const h = Math.max(0, Math.min(1, level));
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <defs>
        <clipPath id="jar-inside">
          <path d="M8.2 11.5h15.6l2.2 4v9.3a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-9.3z" />
        </clipPath>
      </defs>
      <g clipPath="url(#jar-inside)">
        <rect x="5" y="11" width="22" height="18" fill="#E8890C" style={{ transform: `translateY(${(1 - h) * 18}px)`, transition: "transform .6s cubic-bezier(.22,1,.36,1)" }} />
      </g>
      <path d="M8.2 11.5h15.6l2.2 4v9.3a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-9.3z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="6.8" y="4.6" width="18.4" height="5" rx="1.8" fill="currentColor" />
    </svg>
  );
}
