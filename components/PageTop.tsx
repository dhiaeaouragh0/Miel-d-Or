import type { ReactNode } from "react";
import { DEFAULT_BG } from "@/lib/honeys";
import { Drip } from "./Drip";

/** Coloured top of the inner pages: big title, then honey running down into the page. */
export function PageTop({ title, children, colour = DEFAULT_BG, small = false, fill = false }: { title: string; children?: ReactNode; colour?: string; small?: boolean; /** nothing else on the page: take the whole screen */ fill?: boolean }) {
  return (
    <div>
      <div className={`px-5 pt-[112px] lg:px-12 ${small ? "pb-3 lg:pt-[116px]" : "pb-8 lg:pb-12 lg:pt-[150px]"} ${fill ? "min-h-[calc(100svh-110px)]" : ""}`} style={{ background: colour }}>
        <div className="mx-auto max-w-[1344px]">
          <h1 className={`display ${small ? "text-5xl lg:text-7xl" : "max-w-[15ch] text-[3.2rem] sm:text-7xl lg:text-[7rem]"}`}>{title}</h1>
          {children && <div className="mt-5 max-w-[52ch] text-lg leading-relaxed">{children}</div>}
        </div>
      </div>
      <Drip colour={colour} bee />
    </div>
  );
}
