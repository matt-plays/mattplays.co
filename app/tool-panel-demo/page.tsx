import type { Metadata } from "next";
import { CoverGeneratorDemo } from "@/packages/tool-panel/demo/CoverGeneratorDemo";

/*
 * Mount point for the tool-panel kit demo. This file is the only place the
 * site touches the kit: it is unlinked, not indexed, and outside (site).
 */

export const metadata: Metadata = {
  title: "Tool panel kit · demo",
  robots: { index: false, follow: false },
};

export default function ToolPanelDemoPage() {
  return <CoverGeneratorDemo />;
}
