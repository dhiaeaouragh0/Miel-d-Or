const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets deploy.sh build into another folder (NEXT_DIST_DIR) without touching the live .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  images: {
    // Uploaded images get random file names (backend-saas storage.js), so an
    // optimised copy can be kept for 30 days instead of the 60 s default.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Only these hosts may go through the image optimiser.
    remotePatterns: [
      { protocol: "https", hostname: "saas.dhiae.space" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

module.exports = withNextIntl(nextConfig);
