import { Suspense } from "react";

// The checkout reads ?productId=&variantSku= (useSearchParams), so it needs a
// Suspense boundary to let the rest of the page be pre-rendered.
export default function CommanderLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-honey" />}>
      {children}
    </Suspense>
  );
}
