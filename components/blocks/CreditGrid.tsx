import { Fragment } from "react";
import RichText from "@/components/RichText";
import { editRich, editText, type EditTarget } from "@/components/edit/editable";
import { isSimple, toEditHtml } from "@/lib/edit/portable";
import { withCapitalFirstLetter } from "@/lib/headline";
import type { CreditGridBlock } from "./types";
import { ClosingSpacer } from "./ClosingSpacer";

/**
 * Closing credits section (Webflow's `.creditgrid` with `.iscreditgrid`).
 * Credit values store multi-name lists as newline-separated strings; the
 * export rendered them with <br>. The item/spacer `w-node` id pairs come from
 * the export component and repeat every four items (all map to the same
 * 3-column span in the ported CSS).
 */
const ITEM_IDS: [string, string][] = [
  [
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f432-a4c9f42e",
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f435-a4c9f42e",
  ],
  [
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f43d-a4c9f42e",
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f440-a4c9f42e",
  ],
  [
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f447-a4c9f42e",
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f44a-a4c9f42e",
  ],
  [
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f451-a4c9f42e",
    "w-node-_66c135a1-4002-6b20-e532-9653a4c9f454-a4c9f42e",
  ],
];

function Lines({ value }: { value: string }) {
  const lines = value.split("\n");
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
              {credits.map((credit, i) => {
                const [itemId, spacerId] = ITEM_IDS[i % ITEM_IDS.length];
                return (
                  <div key={credit._key} id={itemId} className="creditgrid-item">
                    <div
                      className="site-title-xs creditgrid-label"
                      {...editText(edit, [...at, "credits", credit._key, "label"], { placeholder: "Label" })}
                    >
                      {credit.label}
                    </div>
                    <div id={spacerId} className="spacer-xs"></div>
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
                          <Lines value={credit.value ?? ""} />
                        </a>
                      ) : (
                        <Lines value={credit.value ?? ""} />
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
