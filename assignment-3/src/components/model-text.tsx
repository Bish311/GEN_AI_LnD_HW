import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";

type Children = { children?: ReactNode };

// A reply's headings sit under the page's own h1 and h2.
function Heading({ children }: Children) {
  return <h3 className="text-[1.15em] font-semibold">{children}</h3>;
}

function Subheading({ children }: Children) {
  return <h4 className="font-semibold">{children}</h4>;
}

const listClass = "space-y-1 pl-6 [&_li>*+*]:mt-2";

const components: Components = {
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Subheading,
  h5: Subheading,
  h6: Subheading,
  // Plans put each task on its own line with a single line break.
  p: ({ children }) => <p className="whitespace-pre-line">{children}</p>,
  ul: ({ children }) => <ul className={`list-disc ${listClass}`}>{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className={`list-decimal ${listClass}`}>
      {children}
    </ol>
  ),
  blockquote: ({ children }) => <blockquote className="space-y-4 pl-4 text-muted-foreground">{children}</blockquote>,
  // The href is empty when the address was unsafe, such as javascript:.
  a: ({ children, href }) =>
    href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
        {children}
      </a>
    ) : (
      <>{children}</>
    ),
  // Loading a remote image would tell its server who is reading.
  img: ({ alt }) => <span>{alt ? `[Image not shown: ${alt}]` : "[Image not shown]"}</span>,
  pre: ({ children }) => (
    <pre
      tabIndex={0}
      role="group"
      aria-label="Code"
      className="overflow-x-auto bg-card p-3 leading-relaxed focus-visible:-outline-offset-2 [&_code]:bg-transparent [&_code]:p-0"
    >
      {children}
    </pre>
  ),
  code: ({ children }) => <code className="bg-card px-1 font-mono text-[0.875rem]">{children}</code>,
};

// Text the model wrote: Markdown with raw HTML left off, in the face that marks it as the model's.
export function ModelText({ text }: { text: string }) {
  return (
    <div className="space-y-4 font-serif text-[1.0625rem] leading-[1.65] wrap-anywhere">
      <Markdown components={components}>{text}</Markdown>
    </div>
  );
}
