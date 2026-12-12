import { Suspense } from "react";

// The checkout reads ?productId=&variantSku= (useSearchParams), so it needs a
// Suspense boundary to let the rest of the page be pre-rendered.
export default function CommanderLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-24 text-center text-espresso/60">…</div>}>
      {children}
    </Suspense>
  );
}
