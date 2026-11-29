import type { ReactNode } from "react";

function safeLink(href: string) {
  return /^(\/|https?:\/\/)/i.test(href.trim()) ? href.trim() : null;
}

function inlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const token = match[0];
    if (token.startsWith("**")) nodes.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("*")) nodes.push(<em key={match.index}>{token.slice(1, -1)}</em>);
    else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        const href = safeLink(link[2] ?? "");
        nodes.push(href ? <a key={match.index} href={href}>{link[1]}</a> : <span key={match.index}>{link[1]}</span>);
      }
    }
    cursor = match.index + token.length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function ArticleMarkdown({ body }: { body: string[] }) {
  const lines = body.join("\n").split("\n");
  const elements: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (!listItems.length) return;
    elements.push(<ul key={`list-${elements.length}`}>{listItems.map((item, index) => <li key={index}>{inlineMarkdown(item)}</li>)}</ul>);
    listItems = [];
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      return;
    }
    if (/^[-*] /.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*] /, ""));
      return;
    }
    flushList();
    if (/^### /.test(trimmed)) elements.push(<h3 key={index}>{inlineMarkdown(trimmed.slice(4))}</h3>);
    else if (/^## /.test(trimmed)) elements.push(<h2 key={index}>{inlineMarkdown(trimmed.slice(3))}</h2>);
    else if (/^# /.test(trimmed)) elements.push(<h1 key={index}>{inlineMarkdown(trimmed.slice(2))}</h1>);
    else if (/^> /.test(trimmed)) elements.push(<blockquote key={index}>{inlineMarkdown(trimmed.slice(2))}</blockquote>);
    else elements.push(<p key={index}>{inlineMarkdown(trimmed)}</p>);
  });
  flushList();
  return <>{elements}</>;
}
