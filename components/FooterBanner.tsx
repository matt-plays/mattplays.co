/* eslint-disable @next/next/no-img-element */

/**
 * The band over the footer (watershed--x-banner-personal, 3429:21134).
 *
 * A ridgeline at dusk, worked over: a refracted band of itself along the
 * bottom left, a grain that darkens the left quarter, the site's own
 * twenty-four columns drawn in light over all of it, and at the bottom right
 * a panel of tracing paper with one line set large and cut off by the edge
 * of the page.
 *
 * What is live and what is a picture
 * ---------------------------------
 * The columns are columns: twenty-four elements on --col, the same measure
 * every grid on the site is set to, so they land on the page's real grid at
 * any width rather than being baked into an image at one.
 *
 * The line is text. It is cropped by the panel, not drawn short -- the whole
 * sentence is in the markup and a screen reader gets all of it; the edge of
 * the page is what takes the rest of it away. The sheet of tracing paper is
 * laid over it, so the words read through the paper rather than sit on it.
 *
 * It is cropped the same way at every width, the way a drawing of it would
 * be: the size is a share of the panel, the measurements around it are in
 * ems, and the turn after "brands" is written in rather than left to the
 * wrapper. Nothing in the block is free to change its mind about where it
 * breaks, so the same two thirds of the sentence shows on every screen.
 *
 * The photographic layers are pictures, and they are pictures on purpose.
 * The file builds two of them with a WebGPU shader (Pattern refraction, set
 * to circles), which would mean shipping a shader runtime to every page of
 * the site for a footer, on an API no stable browser has finished. These are
 * that shader's own output, exported from the file, so what lands is what
 * Figma drew rather than an approximation of it.
 *
 * How it is cropped
 * -----------------
 * The stage is the composition at its full height; the band around it is
 * whatever the window can spare under the footer's own content, and it
 * crops the stage from the top (styles/components.css). The bottom is what
 * matters -- the line, the refracted band, the foot of the hill -- so the
 * sky is the first thing to go.
 */

/** The file's grid, and the site's: 24 columns on the container. */
const COLUMNS = 24;

export default function FooterBanner() {
  return (
    <div className="footer-banner">
      <div className="footer-banner__stage">
        <img
          className="footer-banner__ridge"
          src="/images/portfolio-footer-ridgeline.webp"
          alt=""
          loading="lazy"
          decoding="async"
        />

        <img
          className="footer-banner__lens"
          src="/images/portfolio-footer-lens.webp"
          alt=""
          loading="lazy"
          decoding="async"
        />

        <img
          className="footer-banner__grain"
          src="/images/portfolio-footer-grain.webp"
          alt=""
          loading="lazy"
          decoding="async"
        />

        <div className="footer-banner__grid" aria-hidden="true">
          {Array.from({ length: COLUMNS }, (_, i) => (
            <span key={i} className="footer-banner__column" />
          ))}
        </div>

        <div className="footer-banner__plate">
          {/* The line first and the paper over it, as the file has it: the
              sheet is laid on top of the words, not under them. */}
          {/* The turn is written in, not left to the wrapper: a line that
              rewraps is a different crop, and the crop is the point. The
              trailing space keeps it one sentence when it is read aloud. */}
          <p className="footer-banner__line">
            <span>Making brands </span>
            <span>that look the part</span>
          </p>
          <img
            className="footer-banner__paper"
            src="/images/portfolio-footer-paper.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </div>
  );
}
