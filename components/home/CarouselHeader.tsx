import Button from "@/components/Button";
import IconButton from "@/components/IconButton";

/**
 * The top of a Carousel (2820:6264), shared by both of its layouts: the
 * title, then one row on the image columns -- tags, what the work was, and
 * the controls.
 *
 * It does not know what the arrows move. The row layout scrolls a track with
 * them; the zigzag deals its images one place along the path.
 */

export interface CarouselHeaderEdit {
  title: Record<string, unknown>;
  year: Record<string, unknown>;
  tags: Record<string, unknown>;
  tagsText: string;
  description: Record<string, unknown>;
  cta: Record<string, unknown>;
}

export interface CarouselHeaderProps {
  title: string;
  year?: string;
  tags?: string[];
  description?: string;
  /** What the button says. */
  cta?: string;
  href: string;
  /**
   * In edit mode, what makes each piece of the header editable
   * (lib/copy/core.ts). The tags are then one pill holding the whole line,
   * commas and all, because that line is what is stored.
   */
  edit?: CarouselHeaderEdit;
  onStep: (direction: 1 | -1) => void;
  atStart?: boolean;
  atEnd?: boolean;
}

/** From the MPDS icon set (arrow-left / arrow-right), drawn in currentColor. */
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      className="icon-button__icon"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={back ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M13.207 6.232a.75.75 0 0 1 1.06-.025l5.5 5.25a.75.75 0 0 1 0 1.086l-5.5 5.25a.75.75 0 0 1-1.035-1.086l4.146-3.957H4.75a.75.75 0 0 1 0-1.5h12.628l-4.146-3.957a.75.75 0 0 1-.025-1.06"
      />
    </svg>
  );
}

export default function CarouselHeader({
  title,
  year,
  tags = [],
  description,
  cta = "See more",
  href,
  edit,
  onStep,
  atStart = false,
  atEnd = false,
}: CarouselHeaderProps) {
  return (
    <>
      <h2 className="site-title-lg work-carousel__title" {...edit?.title}>
        {title}
      </h2>

      <div className="work-carousel__details">
        <ul className="work-carousel__tags">
          {year ? (
            <li className="site-caption work-tag work-tag--square" {...edit?.year}>
              {year}
            </li>
          ) : null}
          {edit ? (
            <li className="site-caption work-tag" {...edit.tags}>
              {edit.tagsText}
            </li>
          ) : (
            tags.map((tag) => (
              <li key={tag} className="site-caption work-tag">
                {tag}
              </li>
            ))
          )}
        </ul>
        {description ? (
          <p className="site-body-sm work-carousel__body" {...edit?.description}>
            {description}
          </p>
        ) : null}
        <div className="work-carousel__action">
          <div className="work-carousel__arrows">
            <IconButton
              variant="outline"
              label={`Previous ${title} image`}
              disabled={atStart}
              onClick={() => onStep(-1)}
            >
              <Arrow back />
            </IconButton>
            <IconButton
              variant="outline"
              label={`Next ${title} image`}
              disabled={atEnd}
              onClick={() => onStep(1)}
            >
              <Arrow />
            </IconButton>
          </div>
          <Button href={href}>{edit ? <span {...edit.cta}>{cta}</span> : cta}</Button>
        </div>
      </div>
    </>
  );
}
