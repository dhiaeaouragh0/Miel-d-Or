import type { CSSProperties } from "react";
import { imageSet, type Honey } from "@/lib/honeys";

type V = CSSProperties & Record<`--${string}`, string | number>;

/* Where the plants float, on the 1440 x 900 drawing (x, y, width), then on phones (mx, my, mw). */
const PIECES = [
  { f: "a", x: 236, y: 396, w: 262, r: -8, mx: 424, my: 520, mw: 190, d: 4.6, dl: -1.2 },
  { f: "b", x: 986, y: 208, w: 176, r: 8, mx: 858, my: 322, mw: 138, d: 3.8, dl: -2.4 },
  { f: "c", x: 408, y: 178, w: 104, r: -16, mx: 474, my: 244, mw: 78, d: 3.4, dl: -0.6 },
  { f: "b", x: 1186, y: 446, w: 150, r: 152, far: true, mx: 0, my: 0, mw: 0, d: 4.9, dl: -3.1 },
  { f: "c", x: 962, y: 648, w: 112, r: 24, mx: 882, my: 664, mw: 92, d: 3.6, dl: -1.8 },
];
const CORNERS = [
  { f: "a", x: -84, y: 92, w: 316, r: 26, d: 5.0, dl: -2 },
  { f: "b", x: 1316, y: 214, w: 250, r: -14, d: 4.4, dl: -1 },
];

/**
 * The honey on its own colour: huge word, jar in front of it, plants floating
 * around. Pure decoration (aria-hidden): the page says the same thing in text.
 */
export function HoneyScene({
  honey,
  locale,
  priority = false,
  corners = true,
}: {
  honey: Honey;
  locale: string;
  priority?: boolean;
  corners?: boolean;
}) {
  const l = locale === "ar" ? "ar" : "fr";
  const shape = honey.key === "coffret" ? "jar wide" : honey.key === "rayon" ? "jar comb" : "jar";
  return (
    <div className="scene" aria-hidden="true">
      <div className="layer" data-f="word">
        <span className="word" lang={l} dir="auto" style={{ "--ww": honey.wordWidth[l] } as V}>
          {honey.word[l]}
        </span>
      </div>
      {honey.key !== "rayon" && (
        <div className="layer" data-f="shadow">
          <span className={honey.key === "coffret" ? "floor floor-wide" : "floor"} />
        </div>
      )}
      <div className="layer" data-f="jar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={shape}
          src={honey.image.src}
          srcSet={imageSet(honey)}
          sizes="(max-width: 820px) 66vw, 26vw"
          width={honey.image.w}
          height={honey.image.h}
          alt=""
          draggable={false}
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : "auto"}
        />
      </div>
      {honey.plants && (
        <>
          <div className="layer" data-f="plants">
            {PIECES.map((p, i) => (
              <div
                key={i}
                className={p.far ? "piece far" : "piece"}
                style={
                  { "--x": p.x, "--y": p.y, "--w": p.w, "--mx": p.mx, "--my": p.my, "--mw": p.mw, "--r": `${p.r}deg`, "--d": `${p.d}s`, "--dl": `${p.dl}s` } as V
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/miels/v1/${honey.key}-${p.f}.webp`} width={360} height={360} alt="" draggable={false} decoding="async" fetchPriority="low" />
              </div>
            ))}
          </div>
          {corners && (
            <div className="layer" data-f="corner">
              {CORNERS.map((p, i) => (
                <div
                  key={i}
                  className="piece far"
                  style={{ "--x": p.x, "--y": p.y, "--w": p.w, "--r": `${p.r}deg`, "--d": `${p.d}s`, "--dl": `${p.dl}s` } as V}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/miels/v1/${honey.key}-${p.f}-flou.webp`} width={200} height={200} alt="" draggable={false} decoding="async" loading="lazy" />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
