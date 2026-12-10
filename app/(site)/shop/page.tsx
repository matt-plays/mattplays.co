import LineReveal from "@/components/LineReveal";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop",
  openGraph: { title: "Shop" },
  twitter: { title: "Shop" },
};

export default function ShopPage() {
  return (
    <div className="section-padding">
      <div className="container-width w-container">
        <div className="spacer-xl"></div>
        <h1 className="size-5xl">
          <LineReveal text="coming soon!" autoplay delay="var(--hero-headline-delay)" />
        </h1>
        <div className="spacer-2xl"></div>
      </div>
    </div>
  );
}
