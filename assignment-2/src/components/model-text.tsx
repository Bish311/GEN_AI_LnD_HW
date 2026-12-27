import { isValidElement, memo, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";

type Children = { children?: ReactNode };

// A reply's headings sit under the page's own h1 and h2.
function Heading({ children }: Children) {
  return <h3 className="text-[1.15em] font-semibold">{children}</h3>;
}

function Subheading({ children }: Children) {
  return <h4 className="font-semibold">{children}</h4>;
}

// Only an item of text alone keeps its line breaks: around a block, the kept newlines would show as blank lines.
const listClass =
  "space-y-1 pl-6 [&_li>*+*]:mt-2 [&_li>pre]:mt-2 [&_li:not(:has(>p,>ul,>ol,>pre,>blockquote,>h3,>h4,>hr))]:whitespace-pre-line [&_li:not(:has(>p,>ul,>ol,>pre,>blockquote,>h3,>h4,>hr))_br]:hidden";

function textOf(node: ReactNode): string {
  if (isValidElement<Children>(node)) return textOf(node.props.children);
  if (!Array.isArray(node)) return typeof node === "string" ? node : "";
  let text = "";
  for (const child of node) text += textOf(child);
  return text;
}

// The model names a section on a plain first line, such as "Day 1". Splits that line from the rest.
function splitTitle(children: ReactNode): [ReactNode[], ReactNode[]] | null {
  const nodes = Array.isArray(children) ? children : [children];
  let title = "";
  for (const [index, node] of nodes.entries()) {
    const end = typeof node === "string" ? node.indexOf("\n") : -1;
    if (end < 0) {
      title += textOf(node);
      continue;
    }
    const line = title + node.slice(0, end);
    // A label ("Validation: ...") or a whole sentence is ordinary text, not a section's name.
    if (line.length > 60 || /[\n:]|[.?!]\s*$/.test(line)) return null;
    const head = [...nodes.slice(0, index), node.slice(0, end)];
    return [head, [node.slice(end), ...nodes.slice(index + 1)]];
  }
  return null;
}

// Plans put each task on its own line with a single line break. A hard break's <br> would add a blank line.
function Paragraph({ children }: Children) {
  const parts = splitTitle(children);
  return (
    <p className={`whitespace-pre-line text-pretty [&_br]:hidden${parts ? " not-first:mt-6" : ""}`}>
      {parts ? (
        <>
          <span className="font-semibold">{parts[0]}</span>
          {parts[1]}
        </>
      ) : (
        children
      )}
    </p>
  );
}

const components: Components = {
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Subheading,
  h5: Subheading,
  h6: Subheading,
  p: Paragraph,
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
  // Plex Mono is loaded in one weight, so bold around code must not fake another.
  code: ({ children }) => <code className="bg-card px-1 font-mono text-[0.875rem] font-normal">{children}</code>,
};

// Text the model wrote: Markdown with raw HTML left off, in the face that marks it as the model's.
// Memoized: typing a message must not parse every earlier reply again.
export const ModelText = memo(function ModelText({ text }: { text: string }) {
  return (
    <div className="space-y-4 font-serif text-[1.0625rem] leading-[1.65] wrap-anywhere">
      <Markdown components={components}>{text}</Markdown>
    </div>
  );
});
