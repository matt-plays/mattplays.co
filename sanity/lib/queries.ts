import { defineQuery } from "next-sanity";

export const allProjectsQuery = defineQuery(`
  *[_type == "project"] | order(order asc) {
    _id, title, "slug": slug.current, description, roles, year, color, colorDark, order,
    heroVisual, primaryThumbnail, secondaryThumbnail
  }
`);

/*
 * The nav menu's list of work (SiteNav / Open, 3146:15710): the first three
 * projects in the site's own order, and only what a row shows.
 */
export const menuProjectsQuery = defineQuery(`
  *[_type == "project" && defined(slug.current)] | order(order asc) [0...3] {
    _id, title, "slug": slug.current, roles, color, colorDark, primaryThumbnail, heroVisual
  }
`);

export const projectSlugsQuery = defineQuery(`
  *[_type == "project" && defined(slug.current)].slug.current
`);

export const projectBySlugQuery = defineQuery(`
  *[_type == "project" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, description, roles, year, color, colorDark, order,
    heroVisual, primaryThumbnail, secondaryThumbnail,
    body[] {
      ...,
      _type == "mediaGrid" => {
        items[] {
          ...,
          _type == "image" => { asset-> },
          _type == "videoLoop" => {
            "videoUrl": video.asset->url,
            "videoFile": video.asset->originalFilename,
            "posterUrl": poster.asset->url,
            "posterAspect": poster.asset->metadata.dimensions.aspectRatio
          }
        }
      },
      _type == "videoLoop" => {
        "videoUrl": video.asset->url,
        "videoFile": video.asset->originalFilename,
        "posterUrl": poster.asset->url,
        "posterAspect": poster.asset->metadata.dimensions.aspectRatio
      },
      _type == "siteCompSection" => { media[] { ..., asset-> } }
    }
  }
`);

export const allChangelogQuery = defineQuery(`
  *[_type == "changelogEntry"] | order(date desc) {
    _id, title, "slug": slug.current, date, image, body
  }
`);

export const siteSettingsQuery = defineQuery(`
  *[_type == "siteSettings"][0] {
    promoBar, navLinks, footerLinks, socials
  }
`);

/*
 * Blog.
 *
 * The 60 imported posts carry title/slug/date/body and nothing else: no
 * summary, no mainImage, no thumbnail. So the list queries derive what a card
 * needs rather than assuming it:
 *
 *   - `excerpt` is the first paragraph's text, pulled out in GROQ so a list
 *     never has to ship a whole body to show two lines. `summary` wins when
 *     an editor writes one.
 *   - `cover` is the post's own lead image when it has one, and otherwise the
 *     first image in its body, which is what most of the archive opens with.
 *
 * Which posts are published is not in Sanity: it is the list of slugs in
 * content/published-posts.json (lib/publishedPosts.ts), passed in as $slugs.
 */
/*
 * What a card on an index needs. The cover falls back through the post's own
 * lead image, its thumbnail, and then the first image in its body that is
 * really an image: a post can carry an image block with no asset on it (a
 * video embed's placeholder), and without the `defined(asset)` the card is
 * handed a cover it cannot draw.
 *
 * `characters` is the body's plain text measured, for the read time
 * (components/blog/readTime): the prose itself never leaves the server.
 */
const BLOG_CARD = `
  _id, title, "slug": slug.current, date, featured, color,
  "characters": length(pt::text(body)),
  "cover": coalesce(mainImage, thumbnail, body[_type == "image" && defined(asset)][0]),
  "excerpt": coalesce(
    summary,
    pt::text(body[_type == "block" && style == "normal"][0])
  )
`;

export const publishedBlogPostsQuery = defineQuery(`
  *[_type == "blogPost" && slug.current in $slugs] | order(date desc) { ${BLOG_CARD} }
`);

/* Every post, with what it takes to decide on one: /blog/review. */
export const reviewBlogPostsQuery = defineQuery(`
  *[_type == "blogPost" && defined(slug.current)] | order(date desc) {
    ${BLOG_CARD},
    "images": count(body[_type == "image"]),
    "videos": count(body[_type == "videoEmbed"])
  }
`);

export const blogPostBySlugQuery = defineQuery(`
  *[_type == "blogPost" && slug.current == $slug][0] {
    _id, title, "slug": slug.current, date, summary, color,
    canonicalUrl, canonicalLabel,
    mainImage, thumbnail,
    body[] {
      ...,
      _type == "image" => { asset-> },
      _type == "imageGroup" => { items[] { ..., asset-> } }
    }
  }
`);
