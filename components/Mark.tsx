import type { CSSProperties } from "react";

/**
 * The mattplays.co mark (mark/mattplays.co, 2761:15128), alive: four prints
 * of the same stamp shown one after another, 130ms each, so it shivers the
 * way the original GIF did.
 *
 * It used to be that GIF. A GIF is pixels in one fixed colour; this is the
 * same four prints traced into outlines (public/images/mark-mattplays.svg),
 * so the mark takes whatever ink it is given -- the page's foreground by
 * default, which means it turns with dark mode, and the nav's own ink on a
 * brand-coloured hero.
 *
 * The outlines live in that one file rather than in the page: each frame is
 * drawn with <use>, so the 17kB of path data is fetched once and cached, not
 * sent again in every page's HTML for the nav and again for the footer.
 * <use> passes the colour through, which an <img> of the same file would not.
 *
 * The timing is in styles/components.css (.mark__frame). A visitor who has
 * asked for reduced motion gets the first print, still.
 */

/** Where the outlines are. The nav waits for it on a first load. */
export const MARK_FILE = "/images/mark-mattplays.svg";
const FILE = MARK_FILE;

/* The traced file's own box, and how many prints are in it. */
const VIEW_BOX = "0 0 497 506";
const FRAMES = [0, 1, 2, 3];

export interface MarkProps {
  className?: string;
  /** Names the mark for assistive tech. Omitted, it is treated as decoration. */
  label?: string;
}

export default function Mark({ className, label }: MarkProps) {
  return (
    <svg
      className={["mark", className].filter(Boolean).join(" ")}
      viewBox={VIEW_BOX}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {FRAMES.map((frame) => (
        <use
          key={frame}
          href={`${FILE}#frame-${frame}`}
          className="mark__frame"
          style={{ "--frame": frame } as CSSProperties}
        />
      ))}
    </svg>
  );
}
