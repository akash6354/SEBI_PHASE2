/**
 * Renders Markdown from AI replies as React elements (see lib/markdown.ts). No raw HTML is ever injected.
 * <Markdown> for whole replies; <MarkdownInline> for one-line fields such as list items and justifications.
 */
import { Fragment, type ReactNode } from "react";
import { parseInline, parseMarkdown, type Block, type Inline } from "@/lib/markdown";
import { cn } from "@/lib/utils";

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case "text": return <Fragment key={i}>{n.v}</Fragment>;
      case "br": return <br key={i} />;
      case "code": return <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{n.v}</code>;
      case "strong": return <strong key={i} className="font-semibold">{renderInline(n.c)}</strong>;
      case "em": return <em key={i}>{renderInline(n.c)}</em>;
      case "del": return <del key={i}>{renderInline(n.c)}</del>;
      case "link": return <a key={i} href={n.href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{renderInline(n.c)}</a>;
    }
  });
}

const HEADING_CLASS = ["", "text-lg font-semibold", "text-base font-semibold", "text-[0.95rem] font-semibold", "font-semibold", "font-semibold", "font-semibold"];

function renderBlocks(blocks: Block[]): ReactNode[] {
  return blocks.map((b, i) => {
    switch (b.t) {
      case "h": {
        const Tag = (`h${Math.min(b.level + 2, 6)}`) as "h3" | "h4" | "h5" | "h6";
        return <Tag key={i} className={cn("mt-3 first:mt-0", HEADING_CLASS[b.level])}>{renderInline(b.c)}</Tag>;
      }
      case "p": return <p key={i} className="leading-relaxed">{renderInline(b.c)}</p>;
      case "hr": return <hr key={i} className="border-border" />;
      case "code":
        return <pre key={i} className="overflow-x-auto rounded-lg border bg-code-bg p-3 font-mono text-xs leading-relaxed"><code>{b.v}</code></pre>;
      case "quote": return <blockquote key={i} className="space-y-2 border-l-4 border-primary/50 pl-3 text-muted-foreground">{renderBlocks(b.c)}</blockquote>;
      case "list": {
        const items = b.items.map((it, k) => <li key={k} className="space-y-1 pl-1">{renderBlocks(it)}</li>);
        return b.ordered
          ? <ol key={i} start={b.start} className="list-decimal space-y-1 pl-5">{items}</ol>
          : <ul key={i} className="list-disc space-y-1 pl-5">{items}</ul>;
      }
      case "table":
        return (
          <div key={i} className="overflow-x-auto rounded-lg border">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-muted">
                  {b.head.map((c, j) => <th key={j} style={{ textAlign: b.align[j] ?? "left" }} className="border-b px-2.5 py-1.5 font-semibold [&+th]:border-l">{renderInline(c)}</th>)}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, k) => (
                  <tr key={k} className="even:bg-muted/40">
                    {r.map((c, j) => <td key={j} style={{ textAlign: b.align[j] ?? "left" }} className="border-t px-2.5 py-1.5 align-top [&+td]:border-l">{renderInline(c)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
    }
  });
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  return <div className={cn("space-y-2 break-words text-sm", className)}>{renderBlocks(parseMarkdown(text))}</div>;
}

export function MarkdownInline({ text }: { text: string }) {
  return <>{renderInline(parseInline(text))}</>;
}
