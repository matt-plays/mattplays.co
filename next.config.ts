import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * The About page was at /info, which is what the Webflow site called it
   * and what nothing else did: the nav says About, the file says About, and
   * the address said something else. It is /about now. The old address is
   * out in the world -- in links, in search results, in the press list's
   * own referrers -- so it is sent on for good rather than left to 404, and
   * so is its markdown edition.
   */
  async redirects() {
    return [
      { source: "/info", destination: "/about", permanent: true },
      { source: "/info.md", destination: "/about.md", permanent: true },
    ];
  },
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
