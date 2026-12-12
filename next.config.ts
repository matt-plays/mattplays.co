import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        /*
         * Every page is served two ways -- HTML to browsers, markdown to
         * anything that asks for it (see middleware.ts) -- so every cache
         * between here and the reader has to key on Accept. Without this a
         * CDN can hand an agent the HTML it cached for a browser, or worse,
         * hand a browser markdown.
         *
         * It is set here rather than in the middleware because Next writes
         * its own Vary on the way out and replaces what the middleware set;
         * headers from the config survive that, and caches combine repeated
         * Vary headers rather than letting the last one win.
         */
        source: "/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ];
  },
};

export default nextConfig;
