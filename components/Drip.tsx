// Honey running down from the bottom of a coloured section. The outline is
// computed once (each drip: position, width, length), the colour is a prop.
const DRIPS: [number, number, number][] = [
  [58, 26, 38], [142, 34, 84], [236, 22, 30], [318, 30, 58], [452, 38, 92], [540, 22, 26], [664, 28, 48],
  [772, 34, 76], [858, 22, 34], [990, 36, 88], [1078, 24, 40], [1190, 30, 66], [1302, 38, 90], [1392, 24, 34],
];

function outline(): string {
  const base = 9;
  let d = `M0 0H1440V${base}`;
  for (const [x, w, len] of [...DRIPS].reverse()) {
    const h = w / 2;
    const r = 16;
    const y = base + len - h;
    d += `L${x + h + r} ${base}C${x + h + 4} ${base} ${x + h} ${base + 5} ${x + h} ${base + r}V${y}`;
    d += `C${x + h} ${y + h * 1.32} ${x - h} ${y + h * 1.32} ${x - h} ${y}V${base + r}`;
    d += `C${x - h} ${base + 5} ${x - h - 4} ${base} ${x - h - r} ${base}`;
  }
  return `${d}L0 ${base}Z`;
}
const PATH = outline();

export function Drip({ colour, bee = false }: { colour: string; bee?: boolean }) {
  return (
    <div className="drip" aria-hidden="true" {...(bee ? { "data-bee": "0.5" } : {})}>
      <svg viewBox="0 0 1440 110" preserveAspectRatio="none" fill={colour}>
        <path d={PATH} />
      </svg>
    </div>
  );
}
