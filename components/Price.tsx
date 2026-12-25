import { formatPrice } from "@/lib/utils";

/** Always reads "2 200 DA" from left to right, in French and in Arabic. */
export function Price({ value, className = "" }: { value: number; className?: string }) {
  return (
    <bdi dir="ltr" className={`whitespace-nowrap tabular-nums ${className}`}>
      {formatPrice(value).replace(/\s/g, "\u00a0")}
    </bdi>
  );
}
