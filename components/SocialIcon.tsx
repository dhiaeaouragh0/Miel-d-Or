import { Instagram, Facebook } from "lucide-react";
import type { SocialKey } from "@/lib/contacts";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.6 5.82c-1.02-.9-1.66-2.18-1.66-3.6h-3.09v13.28c0 1.44-1.17 2.6-2.6 2.6a2.6 2.6 0 0 1-2.6-2.6 2.6 2.6 0 0 1 2.6-2.6c.27 0 .53.04.77.12V9.66a5.94 5.94 0 0 0-.77-.05A5.74 5.74 0 0 0 3.5 15.35a5.74 5.74 0 0 0 5.75 5.74 5.74 5.74 0 0 0 5.75-5.74V9.01a7.34 7.34 0 0 0 4.3 1.38V7.25a4.28 4.28 0 0 1-2.7-1.43z" />
    </svg>
  );
}

export function SocialIcon({ name, className = "w-5 h-5" }: { name: SocialKey; className?: string }) {
  if (name === "instagram") return <Instagram className={className} />;
  if (name === "facebook") return <Facebook className={className} />;
  return <TikTokIcon className={className} />;
}
