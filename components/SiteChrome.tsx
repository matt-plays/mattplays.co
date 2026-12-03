import Footer from "@/components/Footer";
import Nav, { type MenuProject } from "@/components/Nav";
import PageTransition from "@/components/PageTransition";
import PromoBar from "@/components/PromoBar";
import RevealFooter from "@/components/RevealFooter";

/**
 * Global site chrome (promo banner, nav, footer, page transition), grayboxed:
 * nothing is fetched from Sanity. The promo banner says its one line, the
 * nav's menu lists three stand-in pieces of work with empty pictures, and
 * the footer falls back to its built-in links.
 *
 * Used by the (site) route-group layout and the root not-found page — NOT by
 * /studio, which needs a bare full-screen canvas.
 */

/* GRAYBOX: the menu's list of work. Each opens /work, which is Coming Soon;
   no image means the row draws an empty box. */
const MENU_PROJECTS: MenuProject[] = [
  { title: "A wumble for a whatsit", href: "/work", roles: "Zibbing, Wumbling" },
  { title: "The great flumadiddle", href: "/work", roles: "Zab direction" },
  { title: "Snoozles, at scale", href: "/work", roles: "Floo, Zizzle systems" },
];

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Everything above the footer is one opaque sheet, so it can scroll
          away over the footer and reveal it (see RevealFooter). */}
      <div className="site-body">
        <PromoBar />
        <Nav projects={MENU_PROJECTS} />
        {children}
        {/* Over the page and under the nav: see PageTransition. */}
        <PageTransition />
      </div>
      <RevealFooter>
        <Footer />
      </RevealFooter>
    </>
  );
}
