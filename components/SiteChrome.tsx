import { CopyProvider } from "@/components/copy/CopyProvider";
import CursorTag from "@/components/CursorTag";
import EditBar from "@/components/edit/EditBar";
import Footer from "@/components/Footer";
import Nav, { type MenuProject } from "@/components/Nav";
import PageTransition from "@/components/PageTransition";
import PromoBar from "@/components/PromoBar";
import RevealFooter from "@/components/RevealFooter";
import type { ProjectCard } from "@/components/blocks/types";
import { getClientCopy } from "@/lib/copy/server";
import { sanityFetch } from "@/sanity/lib/fetch";
import { urlFor } from "@/sanity/lib/image";
import { menuProjectsQuery, siteSettingsQuery } from "@/sanity/lib/queries";
import type { SiteSettings } from "@/sanity/lib/types";

/* The menu's thumbnail is 186 by 105 at most; three times that for a dense
   screen. */
const MENU_THUMB = { width: 558, height: 315 };

/** The three pieces of work the nav's menu lists, ready to draw. */
async function getMenuProjects(): Promise<MenuProject[]> {
  try {
    const projects = await sanityFetch<ProjectCard[]>({
      query: menuProjectsQuery,
      tags: ["project"],
    });
    return projects
      .filter((project) => project.slug && project.title)
      .map((project) => {
        const image = project.primaryThumbnail ?? project.heroVisual;
        return {
          title: project.title as string,
          href: `/work/${project.slug}`,
          roles: project.roles ?? null,
          color: project.color ?? null,
          colorDark: project.colorDark ?? null,
          image: image
            ? urlFor(image)
                .width(MENU_THUMB.width)
                .height(MENU_THUMB.height)
                .fit("crop")
                .auto("format")
                .url()
            : null,
        };
      });
  } catch {
    // The menu stands without its list of work.
    return [];
  }
}

async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    return await sanityFetch<SiteSettings | null>({
      query: siteSettingsQuery,
      tags: ["siteSettings"],
    });
  } catch {
    // The siteSettings document may not exist yet; the chrome components
    // fall back to hardcoded values matching the live site.
    return null;
  }
}

/**
 * Global site chrome (promo bar, nav, footer, page transition). Used by the
 * (site) route-group layout and the root not-found page — NOT by /studio,
 * which needs a bare full-screen canvas.
 */
export default async function SiteChrome({ children }: { children: React.ReactNode }) {
  const [settings, menuProjects, copy] = await Promise.all([
    getSiteSettings(),
    getMenuProjects(),
    getClientCopy(),
  ]);
  const editing = copy.editing;

  return (
    /* The site's copy, for the client components under here: the few lines
       they read, and only where Sanity says something other than the
       default (lib/copy/server.ts). */
    <CopyProvider values={copy.values} editing={editing}>
      {/* Everything above the footer is one opaque sheet, so it can scroll
          away over the footer and reveal it (see RevealFooter). */}
      <div className="site-body">
        {/*
          The banner is off while the rebuild is what people are looking at.
          It says the site is out of date and a new one is coming, which was
          true of the Webflow site and is not true of this one.

          Not deleted and not switched off in Sanity -- the settings, the
          copy and the per-path overrides all still stand, and the component
          still honours `enabled` and its own case-study rule. Taking the
          line out of the chrome is the smallest way to say "not now", and
          putting it back is putting the line back.
        */}
        {false && <PromoBar settings={settings?.promoBar} />}
        <Nav socials={settings?.socials} projects={menuProjects} />
        {children}
        {/* Over the page and under the nav: see PageTransition. */}
        <PageTransition />
        {/* The page's one hover tag, raised by whatever has nothing to
            open yet (components/HoverTag). */}
        <CursorTag />
      </div>
      <RevealFooter>
        <Footer socials={settings?.socials} />
      </RevealFooter>
      {/* Edit mode's bar, and the only place the editor's code is asked for:
          a visitor's page never names it, so a visitor never downloads it
          (lib/edit/session.ts decides who is editing). */}
      {editing ? <EditBar /> : null}
    </CopyProvider>
  );
}
