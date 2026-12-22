import type { PortableTextBlock } from "@portabletext/types";
import type { SanityImageSource } from "@sanity/image-url";

import type { SpaceAfter } from "@/sanity/schemaTypes/blocks/spaceAfter";

/**
 * Shapes returned by `projectBySlugQuery` / `allProjectsQuery` for the work
 * section. Asset references inside body blocks arrive dereferenced (asset->)
 * or flattened to plain URLs (videoLoop) — see sanity/lib/queries.ts.
 */

export interface SanityImageValue {
  _type: "image";
  _key?: string;
  asset?: SanityImageSource | null;
  alt?: string | null;
  rounded?: boolean | null;
  bordered?: boolean | null;
  width?: "full" | "half" | null;
}

export interface TextSectionBlock {
  _type: "textSection";
  _key: string;
  overline?: string | null;
  body?: PortableTextBlock[] | null;
  spaceAfter?: SpaceAfter | null;
}

export interface VideoLoopValue {
  _type: "videoLoop";
  _key?: string;
  width?: "full" | "half" | null;
  videoUrl?: string | null;
  videoFile?: string | null;
  posterUrl?: string | null;
  posterAspect?: number | null;
  bordered?: boolean | null;
  spaceAfter?: SpaceAfter | null;
}

export interface VideoEmbedValue {
  _type: "videoEmbed";
  _key?: string;
  url?: string | null;
  aspectRatio?: string | null;
  spaceAfter?: SpaceAfter | null;
}

export type MediaGridItem = SanityImageValue | VideoLoopValue | VideoEmbedValue;

export interface MediaGridBlock {
  _type: "mediaGrid";
  _key: string;
  layout?: "grid" | "twoUp" | "fullViewport" | "asymm" | null;
  items?: MediaGridItem[] | null;
  spaceAfter?: SpaceAfter | null;
}

export interface SiteCompSectionBlock {
  _type: "siteCompSection";
  _key: string;
  variant?: string | null;
  background?: string | null;
  media?: SanityImageValue[] | null;
  /** A site shown live, in full, in a Desktop slot of its own. */
  liveUrl?: string | null;
  /** How tall that site's page is when it is 1920 wide, in px. */
  liveHeight?: number | null;
  /** What the live site is, for someone who cannot see it. */
  liveLabel?: string | null;
  spaceAfter?: SpaceAfter | null;
}

export interface Credit {
  _key: string;
  label?: string | null;
  value?: string | null;
  url?: string | null;
}

export interface CreditGridBlock {
  _type: "creditGrid";
  _key: string;
  overline?: string | null;
  intro?: PortableTextBlock[] | null;
  credits?: Credit[] | null;
  spaceAfter?: SpaceAfter | null;
}

export interface ProofStat {
  _key: string;
  value?: string | null;
  label?: string | null;
}

export interface SocialProofBlock {
  _type: "socialProof";
  _key: string;
  stats?: ProofStat[] | null;
  spaceAfter?: SpaceAfter | null;
}

export interface QuoteBlock {
  _type: "quote";
  _key: string;
  text?: string | null;
  attribution?: string | null;
  role?: string | null;
  spaceAfter?: SpaceAfter | null;
}

export interface VideoEmbedBlock extends VideoEmbedValue {
  _key: string;
}

export interface VideoLoopBlock extends VideoLoopValue {
  _key: string;
}

export type ProjectBodyBlock =
  | TextSectionBlock
  | MediaGridBlock
  | SiteCompSectionBlock
  | CreditGridBlock
  | QuoteBlock
  | SocialProofBlock
  | VideoEmbedBlock
  | VideoLoopBlock;

export interface ProjectCard {
  _id: string;
  title?: string | null;
  slug?: string | null;
  description?: string | null;
  roles?: string | null;
  /** When the work was made: one year, or a span the CMS writes out in full. */
  year?: string | null;
  color?: string | null;
  /** The same colour deepened for dark mode; absent means one colour for both. */
  colorDark?: string | null;
  order?: number | null;
  heroVisual?: SanityImageSource | null;
  primaryThumbnail?: SanityImageSource | null;
  secondaryThumbnail?: SanityImageSource | null;
}

export interface ProjectDetail extends ProjectCard {
  body?: ProjectBodyBlock[] | null;
}
