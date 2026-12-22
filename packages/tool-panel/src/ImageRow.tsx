"use client";

import { useRef } from "react";
import { IconClose, IconUpload } from "./icons";
import { MiddleTruncate } from "./MiddleTruncate";
import { cx } from "./utils";

export interface ImageRowProps {
  /** Display name of the image. Truncated in the middle so the extension stays visible. */
  name: string;
  /** Second line, e.g. source and dimensions. */
  meta?: string;
  /** Thumbnail URL. A neutral block is drawn when omitted. */
  src?: string;
  /** Called with the file the person picked. The kit does not read it. */
  onReplace: (file: File) => void;
  /** Shows the remove action when provided. */
  onRemove?: () => void;
  /** File input accept attribute. */
  accept?: string;
  replaceLabel?: string;
  removeLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function ImageRow({
  name,
  meta,
  src,
  onReplace,
  onRemove,
  accept = "image/*",
  replaceLabel = "Replace image",
  removeLabel = "Remove image",
  disabled,
  className,
}: ImageRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={cx("tp-row tp-image-row", className)}>
      <div className="tp-image-leading">
        {src ? (
          // A plain <img>: the kit cannot assume a host image component.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="tp-thumb" src={src} alt="" />
        ) : (
          <span className="tp-thumb" aria-hidden="true" />
        )}
        <div className="tp-image-meta">
          <MiddleTruncate className="tp-image-name" text={name} />
          {meta ? <span className="tp-image-source tp-value-2xs">{meta}</span> : null}
        </div>
      </div>
      <div className="tp-trailing tp-image-actions">
        <input
          ref={inputRef}
          className="tp-visually-hidden"
          type="file"
          accept={accept}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) onReplace(file);
            event.currentTarget.value = "";
          }}
        />
        <button
          type="button"
          className="tp-icon-button"
          aria-label={replaceLabel}
          title={replaceLabel}
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <IconUpload />
        </button>
        {onRemove ? (
          <button
            type="button"
            className="tp-icon-button"
            aria-label={removeLabel}
            title={removeLabel}
            disabled={disabled}
            onClick={onRemove}
          >
            <IconClose />
          </button>
        ) : null}
      </div>
    </div>
  );
}
