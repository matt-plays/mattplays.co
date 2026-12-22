import SiteChrome from "@/components/SiteChrome";
import WebMCP from "@/components/WebMCP";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteChrome>
      {children}
      {/* The site's tools, for an agent in the visitor's browser. Draws nothing. */}
      <WebMCP />
    </SiteChrome>
  );
}
