import type { ReactNode, SVGProps } from "react";

/*
 * Icons come from MPDS Icons (Figma), variant
 * "filled=off, stroke=2, radius=1, join=round". The untouched exports sit in
 * ./svg. These components reproduce the same paths and swap the stroke for
 * currentColor so one icon serves both themes.
 */

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;

function createIcon(displayName: string, paths: ReactNode) {
  function Icon({ className, ...props }: IconProps) {
    return (
      <svg
        className={className ? `tp-icon ${className}` : "tp-icon"}
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {paths}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

/** MPDS: arrow-rotate-counter-clockwise, rotate-left */
export const IconReset = createIcon(
  "IconReset",
  <>
    <path d="M4.4834 14.6667C5.58163 17.7738 8.54493 20 12.0282 20C16.4465 20 20.0282 16.4183 20.0282 12C20.0282 7.58172 16.4465 4 12.0282 4C8.93224 4 6.99986 5.5 4.99986 8" />
    <path d="M5 4V8H9" />
  </>,
);

/** MPDS: chevron-down-small */
export const IconChevronDown = createIcon(
  "IconChevronDown",
  <path d="M8 10L11.4697 13.4697C11.7626 13.7626 12.2374 13.7626 12.5303 13.4697L16 10" />,
);

/** MPDS: chevron-right-small */
export const IconChevronRight = createIcon(
  "IconChevronRight",
  <path d="M10 16L13.4697 12.5303C13.7626 12.2374 13.7626 11.7626 13.4697 11.4697L10 8" />,
);

/** MPDS: chevron-grabber-vertical */
export const IconChevronUpDown = createIcon(
  "IconChevronUpDown",
  <>
    <path d="M8 9L11.4697 5.53033C11.7626 5.23744 12.2374 5.23744 12.5303 5.53033L16 9" />
    <path d="M8 15.0001L11.4697 18.4698C11.7626 18.7627 12.2374 18.7627 12.5303 18.4698L16 15.0001" />
  </>,
);

/** MPDS: arrow-out-of-box, upload, share, export */
export const IconUpload = createIcon(
  "IconUpload",
  <>
    <path d="M20 14.75V19C20 19.5523 19.5523 20 19 20H5C4.44772 20 4 19.5523 4 19V14.75" />
    <path d="M16.5 8.5L12 4L7.49999 8.5" />
    <path d="M12 5V15.25" />
  </>,
);

/** MPDS: arrow-inbox, download, file, down, save */
export const IconDownload = createIcon(
  "IconDownload",
  <>
    <path d="M20 15V19C20 19.5523 19.5523 20 19 20H5C4.44772 20 4 19.5523 4 19V15" />
    <path d="M8.5 11L12 14.5L15.5 11" />
    <path d="M12 14V4" />
  </>,
);

/** MPDS: cross-small, crossed small, delete, remove, close */
export const IconClose = createIcon("IconClose", <path d="M8 8L16 16M16 8L8 16" />);

/** MPDS: minus-small, remove, delete */
export const IconMinus = createIcon("IconMinus", <path d="M7 12H17" />);

/** MPDS: plus-small, add small */
export const IconPlus = createIcon("IconPlus", <path d="M12 7V12M12 12V17M12 12H7M12 12H17" />);
