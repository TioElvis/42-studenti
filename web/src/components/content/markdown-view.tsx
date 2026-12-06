"use client";

import * as React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { api } from "@/lib/api";
import type { ContentSection } from "@/lib/types";

/** GitHub-style heading slug ("📌 Bacheca (Board)" -> "-bacheca-board"), so the
 * in-document contents links (`#-bacheca-board`) work like they do on GitHub. */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-")
    .replace(/^/, text.trim().match(/^[^\p{L}\p{N}]/u) ? "-" : "");
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Renders a Markdown file. Raw HTML is never rendered (react-markdown default),
 * links are limited to http(s)/mailto/in-page anchors, and images only load
 * from this app's own content endpoint (no third-party requests). */
export function MarkdownView({ source, section }: { source: string; section: ContentSection }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const ownImages = api.contentFileUrl(section, "");

  const components = React.useMemo<Components>(() => {
    const heading =
      (Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") =>
      function Heading({ children }: { children?: React.ReactNode }) {
        return <Tag data-md-id={slugify(textOf(children))}>{children}</Tag>;
      };
    return {
      h1: heading("h1"),
      h2: heading("h2"),
      h3: heading("h3"),
      h4: heading("h4"),
      h5: heading("h5"),
      h6: heading("h6"),
      a({ href, children }) {
        if (href?.startsWith("#")) {
          return (
            <a
              href={href}
              onClick={(e) => {
                e.preventDefault();
                const id = decodeURIComponent(href.slice(1));
                const target = Array.from(
                  ref.current?.querySelectorAll<HTMLElement>("[data-md-id]") ?? [],
                ).find((el) => el.dataset.mdId === id);
                target?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              {children}
            </a>
          );
        }
        if (href && /^(https?:|mailto:)/i.test(href)) {
          return (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">
              {children}
            </a>
          );
        }
        return <span>{children}</span>;
      },
      img({ src, alt }) {
        if (typeof src === "string" && src.startsWith(ownImages)) {
          // eslint-disable-next-line @next/next/no-img-element
          return <img
              src={src}
              alt={alt ?? ""}
              loading="lazy"
              decoding="async"
              style={{ aspectRatio: "16 / 9", width: "100%", objectFit: "contain" }}
            />;
        }
        return <span className="text-[var(--text-muted)]">{alt}</span>;
      },
      table({ children }) {
        return (
          <div className="md-table">
            <table>{children}</table>
          </div>
        );
      },
    };
  }, [ownImages]);

  return (
    <div ref={ref} className="md-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  );
}
