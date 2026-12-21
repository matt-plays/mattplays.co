import RichText from "@/components/RichText";
import { ClosingSpacer } from "./ClosingSpacer";
import { withCapitalFirstLetter } from "@/lib/headline";
import type { TextSectionBlock } from "./types";

/**
 * Webflow parity: text sections ship inside a `.creditgrid` shell in the
 * export (same wrapper as the credits block), with the copy in a
 * `.textsection-container` placed on the global grid. The duplicated
 * `w-node` ids are intentional — the ported CSS positions these nodes by id.
 *
 * The field is still called an overline, which is what it was: Spezia
 * Extended, upper case, tracked out. The file has it as a heading in
 * Site/Title/XS now, in the page's own ink like the copy under it — see
 * THE TEXT BLOCK in styles/sections.css. Because the style no longer does
 * the shouting, the first letter is capitalised on the way out — see
 * lib/headline.
 */
export default function TextSection({ block }: { block: TextSectionBlock }) {
  return (
    <div className="creditgrid">
      <div className="section-padding">
        <div className="container-width w-container">
          <div className="textsection-container textsection-container--measure">
            {block.overline ? (
              <h2 className="site-title-xs textsection-head">
                {withCapitalFirstLetter(block.overline)}
              </h2>
            ) : null}
            <div className="spacer-xs"></div>
            <div className="text size-lg">
              {block.body ? <RichText value={block.body} plain /> : null}
            </div>
          </div>
          <ClosingSpacer space={block.spaceAfter} />
        </div>
      </div>
    </div>
  );
}
