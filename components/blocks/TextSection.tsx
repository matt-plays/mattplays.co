import RichText from "@/components/RichText";
import { ClosingSpacer } from "./ClosingSpacer";
import { editRich, editText, type EditTarget } from "@/components/edit/editable";
import { isSimple, toEditHtml } from "@/lib/edit/portable";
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
 *
 * In edit mode (`edit`) the heading and the paragraphs are editing regions.
 * The heading is always there then, even when the section has none, so one
 * can be given. The paragraphs are only offered when they are nothing but
 * paragraphs; a body with more in it than that is drawn as usual and left
 * to the Studio (lib/edit/portable.ts).
 */
export default function TextSection({ block, edit }: { block: TextSectionBlock; edit?: EditTarget }) {
  /* A section with no heading and no words is drawn as nothing at all, its
     closing spacer included. Emptied in the Studio and not deleted, it used
     to leave that spacer behind: a gap as tall as the section's Space after,
     under whatever came before it. In edit mode it is still drawn, so there
     is something to type into. */
  const words = (block.body ?? []).some((node) =>
    node._type !== "block"
      ? true
      : ((node as { children?: { text?: string }[] }).children ?? []).some((child) => child.text?.trim()),
  );
  if (!edit && !block.overline?.trim() && !words) return null;

  const at = ["body", block._key];
  const editable = edit && isSimple(block.body) ? edit : undefined;
  return (
    <div className="creditgrid">
      <div className="section-padding">
        <div className="container-width w-container">
          <div className="textsection-container textsection-container--measure">
            {block.overline || edit ? (
              <h2
                className="site-title-xs textsection-head"
                {...editText(edit, [...at, "overline"], { placeholder: "Heading" })}
              >
                {block.overline ? withCapitalFirstLetter(block.overline) : null}
              </h2>
            ) : null}
            <div className="spacer-xs"></div>
            {editable ? (
              <div
                className="text size-lg"
                {...editRich(editable, [...at, "body"], toEditHtml(block.body), "Write something")}
              />
            ) : (
              <div className="text size-lg">
                {block.body ? <RichText value={block.body} plain /> : null}
              </div>
            )}
          </div>
          <ClosingSpacer space={block.spaceAfter} />
        </div>
      </div>
    </div>
  );
}
