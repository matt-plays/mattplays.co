"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { IconChevronUpDown } from "./icons";
import { cx } from "./utils";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  /** Color variant: any CSS color, drawn as the swatch. */
  color?: string;
  /** Color variant: secondary text, usually the hex code. */
  hex?: string;
}

export interface SelectRowProps<T extends string = string> {
  label: string;
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  /** "text" shows the option label. "color" shows swatch, name and hex. */
  variant?: "text" | "color";
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

const MENU_GAP = 4;
const VIEWPORT_MARGIN = 8;

export function SelectRow<T extends string = string>({
  label,
  value,
  options,
  variant = "text",
  onChange,
  disabled,
  className,
}: SelectRowProps<T>) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const menuId = useId();

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex === -1 ? undefined : options[selectedIndex];
  const isColor = variant === "color";

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    setActive(Math.max(0, selectedIndex));
    setOpen(true);
  };

  const closeMenu = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    if (option.value !== value) onChange(option.value);
    closeMenu(true);
  };

  // Show the menu in the top layer and place it against the row.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!open || !menu || !trigger) return;

    if (!menu.matches(":popover-open")) menu.showPopover();

    const row = trigger.getBoundingClientRect();
    const size = menu.getBoundingClientRect();
    const below = row.bottom + MENU_GAP;
    const fitsBelow = below + size.height <= window.innerHeight - VIEWPORT_MARGIN;
    const top = fitsBelow ? below : Math.max(VIEWPORT_MARGIN, row.top - MENU_GAP - size.height);
    const left = Math.max(VIEWPORT_MARGIN, row.right - size.width);

    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.focus({ preventScroll: true });
  }, [open]);

  // Close on light dismiss, and when the row moves under the menu.
  useEffect(() => {
    const menu = menuRef.current;
    if (!open || !menu) return;

    const onToggle = (event: Event) => {
      if ((event as ToggleEvent).newState === "closed") setOpen(false);
    };
    const onViewportChange = (event: Event) => {
      if (event.target instanceof Node && menu.contains(event.target)) return;
      setOpen(false);
    };

    menu.addEventListener("toggle", onToggle);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      menu.removeEventListener("toggle", onToggle);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => Math.min(last, index + 1));
        return;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => Math.max(0, index - 1));
        return;
      case "Home":
        event.preventDefault();
        setActive(0);
        return;
      case "End":
        event.preventDefault();
        setActive(last);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        return;
      case "Escape":
        event.preventDefault();
        closeMenu(true);
        return;
      case "Tab":
        closeMenu(true);
        return;
    }

    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const now = Date.now();
      const buffer = typeahead.current;
      buffer.text = now - buffer.at > 600 ? event.key : buffer.text + event.key;
      buffer.at = now;
      const query = buffer.text.toLowerCase();
      const match = options.findIndex((option) => option.label.toLowerCase().startsWith(query));
      if (match !== -1) setActive(match);
    }
  };

  const optionId = (index: number) => `${menuId}-option-${index}`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={cx("tp-row tp-select", className)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="tp-label">{label}</span>
        <span className="tp-trailing tp-select-trailing">
          {isColor && selected ? (
            <span className="tp-chip" style={{ "--tp-swatch-color": selected.color } as CSSProperties} />
          ) : null}
          <span className={cx("tp-select-value", !isColor && "tp-value-xs")}>{selected?.label ?? ""}</span>
          {isColor && selected?.hex ? <span className="tp-select-hex tp-value-xs">{selected.hex}</span> : null}
          <IconChevronUpDown />
        </span>
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          className="tp-menu tp-text-sm"
          popover="auto"
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={optionId(active)}
          onKeyDown={onMenuKeyDown}
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              id={optionId(index)}
              className="tp-option"
              role="option"
              aria-selected={index === selectedIndex}
              data-active={index === active || undefined}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(index)}
            >
              {isColor ? (
                <span className="tp-chip" style={{ "--tp-swatch-color": option.color } as CSSProperties} />
              ) : null}
              <span className={cx("tp-option-label", !isColor && "tp-value-xs")}>{option.label}</span>
              {isColor && option.hex ? <span className="tp-select-hex tp-value-xs">{option.hex}</span> : null}
              <span className="tp-option-check" aria-hidden="true" />
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
