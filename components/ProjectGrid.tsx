import type { CSSProperties } from "react";
import Link from "next/link";
import { brandSurface, inkOnBrandSurface, surfaceOf } from "@/lib/brandSurface";
import IconButton from "@/components/IconButton";
import type { ProjectCard } from "@/components/blocks/types";
import { urlFor } from "@/sanity/lib/image";

/**
 * The two-column grid of projects: the work index is all of them, and the
 * contact page shows the first few.
 *
 * It mirrors the exported work.html. Each card stacks a primary and
 * secondary thumbnail in the same grid cell (`w-node` ids drive placement in
 * the ported CSS); the secondary crossfades in on hover, which was a Webflow
 * IX2 interaction ("Project Grid Hover", a-8/a-9) replicated with scoped CSS
 * below.
 *
 * The base `transform: scale3d(1,1,1)` on `.is-secondary` is load-bearing:
 * `.masked-image` inside it is `position: absolute; inset: 0` and the
 * wrapper is `position: static` in the ported CSS, so without a transform
 * the image's containing block is the viewport and it paints over the whole
 * page. On live, Webflow IX2 sets an inline transform on this node, which
 * creates the containing block; the scoped CSS reproduces that.
 * Hover-in: opacity 500ms outQuad, scale to 1.05 over 3s outQuad, arrow
 * button inverts instantly -- the file's own timings, kept.
 *
 * Hover-out was instant, because IX2 gave it duration 0 and the transitions
 * were declared inside the :hover rule, where they go away with the hover
 * and have nothing left to run on. It read as a cut: the second picture and
 * the inverted button both vanished on the frame the pointer left. The way
 * out is now its own 100ms on the base rule -- short enough to still feel
 * like leaving rather than like a second animation, long enough that the
 * card settles instead of snapping.
 */
const HOVER_CSS = `
.projectgrid-item .image-wrapper.img-border-radius.projectgrid-image.is-secondary {
  transform: scale3d(1, 1, 1);
  transition: opacity 100ms ease-out, transform 100ms ease-out;
}
.projectgrid-item:hover .image-wrapper.img-border-radius.projectgrid-image.is-secondary {
  opacity: 1;
  transform: scale3d(1.05, 1.05, 1);
  transition: opacity .5s cubic-bezier(.25, .46, .45, .94), transform 3s cubic-bezier(.25, .46, .45, .94);
}
.projectgrid-item .icon-button--outline {
  transition: color 100ms ease-out, border-color 100ms ease-out, background-color 100ms ease-out;
}
.projectgrid-item:hover .icon-button--outline {
  color: var(--button-solid-fg);
  border-color: var(--button-solid-bg-hover);
  background-color: var(--button-solid-bg-hover);
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .projectgrid-item .image-wrapper.img-border-radius.projectgrid-image.is-secondary,
  .projectgrid-item .icon-button--outline { transition: none; }
}
`;

const thumb = (source: unknown, width: number) =>
  urlFor(source as never).width(width).auto("format").url();

export default function ProjectGrid({ projects }: { projects: ProjectCard[] }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOVER_CSS }} />
      <div className="collectionlistwrapper is-grid w-dyn-list">
        <div role="list" className="collectionlist is-grid w-dyn-items">
          {projects.map((project) => (
            <div
              key={project._id}
              id="w-node-_47bab917-9445-42b1-2aff-d2de39b2f4d6-39b2f4d2"
              role="listitem"
              className="collectionitem isgrid w-dyn-item"
            >
              <Link
                href={`/work/${project.slug}`}
                className="projectgrid-item w-inline-block"
                {...surfaceOf(project.color, project.colorDark)}
                /* The card's own highlight: see SELECTION ON ANYTHING THAT
                   BELONGS TO A PROJECT in styles/sections.css. A grid is many
                   projects at once, so the pair has to be on the card. */
                style={
                  project.color
                    ? ({
                        "--card-surface": brandSurface(project.color, project.colorDark),
                        "--card-ink": inkOnBrandSurface(project.color, project.colorDark),
                      } as CSSProperties)
                    : undefined
                }
              >
                <div className="projectgrid-item-image">
                  <div
                    id="w-node-_47bab917-9445-42b1-2aff-d2de39b2f4d9-39b2f4d2"
                    className="image-wrapper img-border-radius projectgrid-image is-primary"
                  >
                    {project.primaryThumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        loading="lazy"
                        decoding="async"
                        alt={project.title ?? ""}
                        src={thumb(project.primaryThumbnail, 1600)}
                        srcSet={`${thumb(project.primaryThumbnail, 800)} 800w, ${thumb(project.primaryThumbnail, 1600)} 1600w`}
                        sizes="(max-width: 767px) 100vw, 50vw"
                        className="masked-image"
                      />
                    ) : null}
                  </div>
                  <div
                    id="w-node-_47bab917-9445-42b1-2aff-d2de39b2f4db-39b2f4d2"
                    className="image-wrapper img-border-radius projectgrid-image is-secondary"
                  >
                    {project.secondaryThumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        loading="lazy"
                        decoding="async"
                        alt=""
                        src={thumb(project.secondaryThumbnail, 1600)}
                        srcSet={`${thumb(project.secondaryThumbnail, 800)} 800w, ${thumb(project.secondaryThumbnail, 1600)} 1600w`}
                        sizes="(max-width: 767px) 100vw, 50vw"
                        className="masked-image"
                      />
                    ) : null}
                  </div>
                </div>
                <div className="spacer-s"></div>
                <div className="projectlist-item-details">
                  <div className="projectlist-item-description">
                    <div className="headline size-2xl textcolor-headline">{project.title}</div>
                    <div className="mono size-xs">{project.roles}</div>
                  </div>
                  {/* Decorative: the card itself is the link, so this
                      must not be a nested interactive element. */}
                  <IconButton decorative variant="outline" />
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
