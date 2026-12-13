import "server-only";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

/** Markdown -> safe HTML (AI and team content is never trusted as raw HTML). */
export function renderMarkdown(md: string) {
  const html = marked.parse(md, { async: false }) as string;
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["h1", "h2", "img"]),
    allowedAttributes: { a: ["href", "title"], img: ["src", "alt"] },
  });
}
