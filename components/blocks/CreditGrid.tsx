import { Fragment } from "react";
import RichText from "@/components/RichText";
import { editRich, editText, type EditTarget } from "@/components/edit/editable";
import { isSimple, toEditHtml } from "@/lib/edit/portable";
import { withCapitalFirstLetter } from "@/lib/headline";
import type { CreditGridBlock } from "./types";
import { ClosingSpacer } from "./ClosingSpacer";

/**
 * Closing credits section (Figma CreditGrid, 2792:5820; Webflow's
 * `.creditgrid` with `.iscreditgrid`). Credit values store multi-name lists
 * as newline-separated strings. The layout and every gap are in
 * styles/sections.css (The credits grid).
 */

/**
 * A name to a line. Read, each name is its own block, so a small gap
 * can stand between them. Edited, they are one run of text broken with <br>,
 * which is what the editor reads lines back from.
 */
function Lines({ value, editing }: { value: string; editing: boolean }) {
  const lines = value.split("\n");
  if (!editing) {
    return (
      <>
        {lines.map((line, i) => (
          <span key={i} className="creditgrid-name">
            {line}
          </span>
        ))}
      </>
    );
  }
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {line}
          {i < lines.length - 1 ? <br /> : null}
        </Fragment>
      ))}
    </>
  );
}

export default function CreditGrid({ block, edit }: { block: CreditGridBlock; edit?: EditTarget }) {
  const credits = block.credits ?? [];
  const at = ["body", block._key];
  const introEditable = edit && block.intro && isSimple(block.intro) ? edit : undefined;
  return (
    <div className="creditgrid">
      <div className="section-padding">
        <div className="container-width w-container">
          {block.overline || block.intro ? (
            <div className="w-layout-grid grid-globalgrid">
              <div
                id="w-node-_0970d66a-2dd6-eb11-632b-6477e8ded166-e8ded162"
                className="textsection-container"
              >
                {block.overline ? (
                  <h2 className="site-title-xs textsection-head" {...editText(edit, [...at, "overline"])}>
                    {withCapitalFirstLetter(block.overline)}
                  </h2>
                ) : null}
                <div
                  id="w-node-_0970d66a-2dd6-eb11-632b-6477e8ded169-e8ded162"
                  className="spacer-xs"
                ></div>
                {introEditable ? (
                  <div
                    className="text size-lg"
                    {...editRich(introEditable, [...at, "intro"], toEditHtml(block.intro))}
                  />
                ) : block.intro ? (
                  <div className="text size-lg">
                    <RichText value={block.intro} plain />
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {credits.length ? (
            <div className="w-layout-grid grid-globalgrid iscreditgrid">
              {credits.map((credit) => {
                return (
                  <div key={credit._key} className="creditgrid-item">
                    <div
                      className="site-title-xs creditgrid-label"
                      {...editText(edit, [...at, "credits", credit._key, "label"], { placeholder: "Label" })}
                    >
                      {/* As the block's own headline is: a capital first
                          letter on the way to the page, whatever was typed. */}
                      {credit.label ? withCapitalFirstLetter(credit.label) : credit.label}
                    </div>
                    {/* A name to a line, and Return makes the next line. A
                        credit that is a link keeps its link: the words are
                        edited inside it. */}
                    <div
                      className="site-body-sm creditgrid-list"
                      {...editText(edit && !credit.url ? edit : undefined, [...at, "credits", credit._key, "value"], {
                        lines: true,
                        placeholder: "Names",
                      })}
                    >
                      {credit.url ? (
                        <a href={credit.url} target="_blank" rel="noopener noreferrer">
                          <Lines value={credit.value ?? ""} editing={Boolean(edit)} />
                        </a>
                      ) : (
                        <Lines value={credit.value ?? ""} editing={Boolean(edit)} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
          <ClosingSpacer space={block.spaceAfter} />
        </div>
      </div>
    </div>
  );
}
