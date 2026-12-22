/* eslint-disable @next/next/no-img-element */

/**
 * ImageSection — the row of photography the 2026 pages set between their
 * content sections (2807:5952 and its siblings). In Figma it is one component
 * whose slots take one to six images; the arrangements it is actually used in
 * are the three below.
 *
 *   single   one image, inside the container, at its own aspect ratio
 *   bleed    one image, edge to edge, cropped to `ratio` when given
 *   collage  three images: one on fourteen columns beside a stack of two
 *
 * The six-image strip is its own component (InfoPhotoStrip), because that one
 * pans as the page scrolls and needs to measure itself to do it.
 *
 * Every arrangement carries the 128 of padding the file puts below it, so a
 * page is a list of sections and nothing has to know what precedes it.
 */

export interface ImageSpec {
  src: string;
  width: number;
  height: number;
  /** Decorative by default: these sit between sections that carry the text. */
  alt?: string;
}

export interface ImageSectionProps {
  layout?: "single" | "bleed" | "collage";
  images: ImageSpec[];
  /**
   * Crops the image to this aspect ratio instead of its own. Only meaningful
   * for `single` and `bleed`.
   */
  ratio?: string;
  /**
   * The last section before the pre-footer: it closes on the larger space
   * (space-3xl) the file gives the end of a page.
   */
  closing?: boolean;
}

function Img({ image, sizes }: { image: ImageSpec; sizes: string }) {
  return (
    <img
      src={image.src}
      sizes={sizes}
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
      alt={image.alt ?? ""}
    />
  );
}

export default function ImageSection({
  layout = "single",
  images,
  ratio,
  closing,
}: ImageSectionProps) {
  const end = closing ? " image-section--closing" : "";
  if (layout === "collage") {
    /* 2-up Asymm: one image beside a stack of two (styles/sections.css). */
    const [lead, ...stack] = images.slice(0, 3);
    if (!lead) return null;
    return (
      <section className={`image-section image-section--collage${end}`}>
        <div className="container-width w-container">
          <div className="image-section__stage">
            <div className="image-section__item">
              <Img image={lead} sizes="(max-width: 767px) 100vw, 60vw" />
            </div>
            {stack.length ? (
              <div className="image-section__stack">
                {stack.map((image) => (
                  <div key={image.src} className="image-section__item">
                    <Img image={image} sizes="(max-width: 767px) 100vw, 40vw" />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  const image = images[0];
  if (!image) return null;

  if (layout === "bleed") {
    return (
      <section className={`image-section image-section--bleed${end}`}>
        <div
          className="image-section__frame"
          style={ratio ? { aspectRatio: ratio } : undefined}
        >
          <Img image={image} sizes="100vw" />
        </div>
      </section>
    );
  }

  return (
    <section className={`image-section image-section--single${end}`}>
      <div className="container-width w-container">
        <div
          className="image-section__frame"
          style={ratio ? { aspectRatio: ratio } : undefined}
        >
          <Img image={image} sizes="(max-width: 1700px) 100vw, 1600px" />
        </div>
      </div>
    </section>
  );
}
