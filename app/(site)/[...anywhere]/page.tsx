import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Coming soon",
  description: "Not here yet. Soon, though.",
  robots: { index: false },
};

/**
 * GRAYBOX: every interior page is this one. The real routes (work, about,
 * blog, shop, changelog and the rest) live on redesign/2026; on this branch
 * they are all Coming Soon, so a catch-all answers for anywhere a visitor
 * lands. The homepage's own route still wins over it.
 */
export default function ComingSoon() {
  return (
    <main className="coming-soon">
      <div className="container-width w-container coming-soon__inner">
        <h1 className="headline coming-soon__headline">Coming soon</h1>
        <p className="site-subhead coming-soon__line">
          This page is still a wumble in the works. The zibs are being zabbed, the flumments
          flumed. Come back when the snazzing is done.
        </p>
      </div>
    </main>
  );
}
