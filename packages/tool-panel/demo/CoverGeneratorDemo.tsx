"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Hint,
  IconDownload,
  ImageRow,
  InputRow,
  Nested,
  Panel,
  PanelFooter,
  PanelHeader,
  Section,
  SelectRow,
  SliderRow,
  StepperRow,
  SwatchRow,
  ToggleRow,
  type PanelTheme,
  type SelectOption,
  type SwatchOption,
} from "../index";
import "../tokens.css";
import "../tool-panel.css";
import "./demo.css";

/*
 * Example content only. Everything brand- or tool-specific lives in this
 * file: the kit itself ships no colors, option lists or labels.
 */

const COVER_COLORS: SwatchOption[] = [
  { value: "cobalt-50", color: "#2f5bff", label: "Cobalt 50" },
  { value: "cobalt-80", color: "#0b1f8f", label: "Cobalt 80" },
  { value: "cobalt-100", color: "#0a1033", label: "Cobalt 100" },
  { value: "ink", color: "#131b24", label: "Ink" },
  { value: "slate", color: "#3a4350", label: "Slate" },
  { value: "cobalt-20", color: "#c1d2fe", label: "Cobalt 20" },
  { value: "mist", color: "#f5f7fa", label: "Mist" },
];

const PALETTE: SelectOption[] = [
  { value: "sun-10", label: "Sun 10", color: "#fddcd5", hex: "#FDDCD5" },
  { value: "cobalt-20", label: "Cobalt 20", color: "#c1d2fe", hex: "#C1D2FE" },
  { value: "cobalt-50", label: "Cobalt 50", color: "#2f5bff", hex: "#2F5BFF" },
  { value: "cobalt-100", label: "Cobalt 100", color: "#0a1033", hex: "#0A1033" },
  { value: "mist", label: "Mist", color: "#f5f7fa", hex: "#F5F7FA" },
];

const withCustom = (hex: string): SelectOption[] => [
  { value: "custom", label: "Custom", color: hex, hex: hex.toUpperCase() },
  ...PALETTE,
];

const SHADOW_OPTIONS = withCustom("#7a8499");
const HIGHLIGHT_OPTIONS = withCustom("#fffbf3");

const PRESETS: SelectOption[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "vivid", label: "Vivid" },
  { value: "mono", label: "Mono" },
];

const DEFAULTS = {
  headline: "What to expect from sustainability policy in 2027",
  fileName: "what-to-expect-from-sustainability-policy-in-2027",
  coverColor: "cobalt-50",
  tabColor: "sun-10",
  image: { name: "aerial-coastline-at-dusk-4000x2667.jpg", meta: "Unsplash · 4000×2667", src: undefined as string | undefined },
  zoom: 1,
  horizontal: 50,
  vertical: 50,
  mirror: true,
  tiltShift: true,
  keepCorner: false,
  focusSize: 22,
  blurStrength: 24,
  falloff: 4.25,
  dotPattern: true,
  lineWork: true,
  fadeIn: 50,
  backgroundLp: true,
  backgroundEmail: true,
  backgroundSocial: true,
  backgroundPadding: 3,
  preset: "light",
  shadows: "custom",
  mids: "cobalt-20",
  highlights: "custom",
  contrast: 1,
  brightness: 0,
  grain: 0.1,
};

type State = typeof DEFAULTS;
type Sections = Record<"copy" | "cover" | "art" | "background" | "duo", boolean>;

const SECTION_DEFAULTS: Sections = { copy: true, cover: true, art: true, background: false, duo: true };

const percent = (value: number) => `${value}%`;
const fixed2 = (value: number) => value.toFixed(2);
const times = (value: number) => `${value.toFixed(2)}×`;

interface CoverPanelProps {
  theme: PanelTheme;
  state: State;
  set: <K extends keyof State>(key: K, value: State[K]) => void;
  sections: Sections;
  setSection: (key: keyof Sections, open: boolean) => void;
  onReset: () => void;
  onDownload: () => void;
}

function CoverPanel({ theme, state, set, sections, setSection, onReset, onDownload }: CoverPanelProps) {
  const backgroundSummary =
    [state.backgroundLp && "LP", state.backgroundEmail && "Email", state.backgroundSocial && "Social"]
      .filter(Boolean)
      .join(" · ") || "None";

  const replaceImage = (file: File) => {
    const src = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () =>
      set("image", { name: file.name, meta: `Local · ${probe.naturalWidth}×${probe.naturalHeight}`, src });
    probe.onerror = () => set("image", { name: file.name, meta: "Local", src });
    probe.src = src;
  };

  return (
    <Panel theme={theme}>
      <PanelHeader title="Cover generator" onReset={onReset} />

      <Section title="Copy" open={sections.copy} onOpenChange={(open) => setSection("copy", open)}>
        <Group>
          <InputRow
            label="Headline"
            layout="stacked"
            multiline
            value={state.headline}
            onChange={(value) => set("headline", value)}
          />
          <InputRow label="File name" truncate="middle" value={state.fileName} onChange={(value) => set("fileName", value)} />
        </Group>
      </Section>

      <Section title="Cover" open={sections.cover} onOpenChange={(open) => setSection("cover", open)}>
        <Group>
          <SwatchRow
            label="Cover color"
            value={state.coverColor}
            options={COVER_COLORS}
            onChange={(value) => set("coverColor", value)}
          />
          <SelectRow
            label="Tab color"
            variant="color"
            value={state.tabColor}
            options={PALETTE}
            onChange={(value) => set("tabColor", value)}
          />
        </Group>
        <Hint>The tab keeps its color when the Duo changes.</Hint>
      </Section>

      <Section title="Cover art" open={sections.art} onOpenChange={(open) => setSection("art", open)}>
        <Group>
          <ImageRow
            name={state.image.name}
            meta={state.image.meta}
            src={state.image.src}
            onReplace={replaceImage}
            onRemove={() => set("image", { name: "No image", meta: "Add a photo", src: undefined })}
          />
          <SliderRow
            label="Zoom"
            value={state.zoom}
            min={1}
            max={4}
            step={0.01}
            format={times}
            onChange={(value) => set("zoom", value)}
          />
          <SliderRow
            label="Horizontal"
            value={state.horizontal}
            min={0}
            max={100}
            format={percent}
            onChange={(value) => set("horizontal", value)}
          />
          <SliderRow
            label="Vertical"
            value={state.vertical}
            min={0}
            max={100}
            format={percent}
            onChange={(value) => set("vertical", value)}
          />
          <ToggleRow label="Mirror" checked={state.mirror} onChange={(value) => set("mirror", value)} />
          <ToggleRow label="Tilt-shift Duo" checked={state.tiltShift} onChange={(value) => set("tiltShift", value)} />
          <Nested open={state.tiltShift}>
            <ToggleRow
              label="Keep corner natural"
              checked={state.keepCorner}
              onChange={(value) => set("keepCorner", value)}
            />
            <SliderRow
              label="Focus size"
              value={state.focusSize}
              min={0}
              max={100}
              format={percent}
              onChange={(value) => set("focusSize", value)}
            />
            <SliderRow
              label="Blur strength"
              value={state.blurStrength}
              min={0}
              max={100}
              onChange={(value) => set("blurStrength", value)}
            />
            <SliderRow
              label="Falloff"
              value={state.falloff}
              min={0}
              max={10}
              step={0.05}
              format={fixed2}
              onChange={(value) => set("falloff", value)}
            />
          </Nested>
          <ToggleRow label="Dot pattern" checked={state.dotPattern} onChange={(value) => set("dotPattern", value)} />
          <ToggleRow label="Line work" checked={state.lineWork} onChange={(value) => set("lineWork", value)} />
          <SliderRow
            label="Fade in"
            value={state.fadeIn}
            min={0}
            max={100}
            format={percent}
            onChange={(value) => set("fadeIn", value)}
          />
        </Group>
      </Section>

      <Section
        title="Background"
        summary={backgroundSummary}
        open={sections.background}
        onOpenChange={(open) => setSection("background", open)}
      >
        <Group>
          <ToggleRow label="LP" checked={state.backgroundLp} onChange={(value) => set("backgroundLp", value)} />
          <ToggleRow
            label="Email"
            checked={state.backgroundEmail}
            onChange={(value) => set("backgroundEmail", value)}
          />
          <ToggleRow
            label="Social"
            checked={state.backgroundSocial}
            onChange={(value) => set("backgroundSocial", value)}
          />
          <StepperRow
            label="Padding"
            value={state.backgroundPadding}
            min={0}
            max={8}
            onChange={(value) => set("backgroundPadding", value)}
          />
        </Group>
      </Section>

      <Section title="Duo color" open={sections.duo} onOpenChange={(open) => setSection("duo", open)}>
        <Group>
          <SelectRow
            label="Preset"
            value={state.preset}
            options={PRESETS}
            onChange={(value) => set("preset", value)}
          />
          <SelectRow
            label="Shadows"
            variant="color"
            value={state.shadows}
            options={SHADOW_OPTIONS}
            onChange={(value) => set("shadows", value)}
          />
          <SelectRow
            label="Mids"
            variant="color"
            value={state.mids}
            options={PALETTE}
            onChange={(value) => set("mids", value)}
          />
          <SelectRow
            label="Highlights"
            variant="color"
            value={state.highlights}
            options={HIGHLIGHT_OPTIONS}
            onChange={(value) => set("highlights", value)}
          />
          <SliderRow
            label="Contrast"
            value={state.contrast}
            min={0}
            max={4}
            step={0.01}
            format={fixed2}
            onChange={(value) => set("contrast", value)}
          />
          <SliderRow
            label="Brightness"
            value={state.brightness}
            min={-1}
            max={1}
            step={0.01}
            format={fixed2}
            onChange={(value) => set("brightness", value)}
          />
          <SliderRow
            label="Grain"
            value={state.grain}
            min={0}
            max={1}
            step={0.01}
            format={fixed2}
            onChange={(value) => set("grain", value)}
          />
        </Group>
      </Section>

      <PanelFooter>
        <Button icon={<IconDownload />} onClick={onDownload}>
          Download the suite (.zip)
        </Button>
        <Button variant="secondary" onClick={onReset}>
          Reset to defaults
        </Button>
      </PanelFooter>
    </Panel>
  );
}

export function CoverGeneratorDemo() {
  const [state, setState] = useState<State>(DEFAULTS);
  const [sections, setSections] = useState<Sections>(SECTION_DEFAULTS);
  const [status, setStatus] = useState("Both panels share one state. Change either.");

  const set: CoverPanelProps["set"] = (key, value) => setState((current) => ({ ...current, [key]: value }));
  const setSection: CoverPanelProps["setSection"] = (key, open) =>
    setSections((current) => ({ ...current, [key]: open }));

  const shared = {
    state,
    set,
    sections,
    setSection,
    onReset: () => {
      setState(DEFAULTS);
      setSections(SECTION_DEFAULTS);
      setStatus("Reset to defaults.");
    },
    onDownload: () => setStatus(`Download requested for “${state.fileName}”. The demo exports nothing.`),
  };

  return (
    <div className="tp-demo">
      <div className="tp-demo-stage" data-tp-theme="light">
        <CoverPanel theme="light" {...shared} />
      </div>
      <div className="tp-demo-stage" data-tp-theme="dark">
        <CoverPanel theme="dark" {...shared} />
      </div>
      <p className="tp-demo-status" role="status" data-tp-theme="dark">
        {status}
      </p>
    </div>
  );
}
