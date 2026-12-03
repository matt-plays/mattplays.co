import IconButton from "@/components/IconButton";
import type { PostHeading } from "@/components/blog/PostBody";
import PostNav from "@/components/blog/PostNav";

/**
 * The two rails beside a post (TextRow / Content (Share + Nav), 2681:7445):
 * on the left the post's sections, on the right the ways to pass it on. Both
 * stand in the page's margins, outside the grid the post is set on, and stay
 * in view as the post is read. The list of sections is components/blog/
 * PostNav, which also marks the one being read.
 *
 * They are there only when there is a margin to stand in: on a screen too
 * narrow for the rail to clear the text, neither is drawn (styles/
 * editorial.css). A post with no sections has no left rail.
 */

const ICON = {
  viewBox: "0 0 20 20",
  className: "icon-button__icon",
  "aria-hidden": true,
  focusable: false,
} as const;

const XIcon = () => (
  <svg {...ICON} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
    <path d="M3.75 3.75h3.3l9.2 12.5h-3.3z" />
    <path d="M15.75 3.75l-4.6 5.3M8.85 11l-4.6 5.25" strokeLinecap="round" />
  </svg>
);

const FacebookIcon = () => (
  <svg {...ICON} fill="currentColor">
    <path d="M11.4 17v-6.2h2.1l.3-2.5h-2.4V6.8c0-.75.25-1.25 1.35-1.25h1.15V3.3c-.25-.05-.95-.1-1.75-.1-1.85 0-3.1 1.1-3.1 3.2v1.9H7v2.5h2.05V17z" />
  </svg>
);

const LinkedInIcon = () => (
  <svg {...ICON} fill="currentColor">
    <path d="M4 8h2.5v8.5H4z" />
    <circle cx="5.25" cy="5" r="1.5" />
    <path d="M8.4 8h2.4v1.15c.4-.75 1.35-1.4 2.6-1.4 2.2 0 3.1 1.35 3.1 3.6v5.15H14v-4.6c0-1.1-.35-1.85-1.35-1.85-1.05 0-1.75.75-1.75 1.9v4.55H8.4z" />
  </svg>
);

const EmailIcon = () => (
  <svg {...ICON} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
    <rect x="2.75" y="4.75" width="14.5" height="10.5" rx="1" />
    <path d="M3.5 6l6.5 5 6.5-5" strokeLinecap="round" />
  </svg>
);

export default function PostRails({
  headings,
  title,
  url,
}: {
  headings: PostHeading[];
  title: string;
  /** The post's own address, in full: what is shared. */
  url: string;
}) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const outside = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <>
      {headings.length ? (
        <div className="post__rail post__rail--nav">
          <PostNav headings={headings} />
        </div>
      ) : null}

      <div className="post__rail post__rail--share">
        <div className="post__rail-inner post-share">
          <IconButton variant="outline" label="Share on X" href={`https://x.com/intent/post?url=${u}&text=${t}`} {...outside}>
            <XIcon />
          </IconButton>
          <IconButton variant="outline" label="Share on Facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} {...outside}>
            <FacebookIcon />
          </IconButton>
          <IconButton variant="outline" label="Share on LinkedIn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${u}`} {...outside}>
            <LinkedInIcon />
          </IconButton>
          <IconButton variant="outline" label="Share by email" href={`mailto:?subject=${t}&body=${u}`}>
            <EmailIcon />
          </IconButton>
        </div>
      </div>
    </>
  );
}
