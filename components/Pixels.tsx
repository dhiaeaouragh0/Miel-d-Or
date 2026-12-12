"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getStoreInfo } from "@/lib/api";
import { initPixels, trackPageView } from "@/lib/pixels";

// Loads the store's Facebook/TikTok pixels (ids set in webdz) and sends a
// PageView on every page change. Fetched in the browser so the cached pages
// never depend on it.
export function Pixels() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getStoreInfo()
      .then((store) => initPixels(store.pixels, store.currency))
      .catch(() => initPixels(null))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) trackPageView();
  }, [ready, pathname]);

  return null;
}
