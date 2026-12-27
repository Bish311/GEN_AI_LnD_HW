import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ModelText } from "./model-text";

function render(text: string): string {
  return renderToStaticMarkup(createElement(ModelText, { text }));
}

describe("ModelText", () => {
  it("formats bold, lists, inline code and fenced code", () => {
    const html = render("A **closure**:\n\n- uses `count`\n\n```js\nlet a = 1;\n```");

    expect(html).toContain(">closure</strong>");
    expect(html).toContain("<li");
    expect(html).toContain(">count</code>");
    expect(html).toContain('<pre tabindex="0" role="group" aria-label="Code"');
    expect(html).toContain("let a = 1;");
    expect(html).not.toContain("```");
  });

  it("keeps single line breaks", () => {
    expect(render("Day 1\nRead: 30 minutes")).toMatch(/<p class="whitespace-pre-line[^"]*">Day 1\nRead: 30 minutes<\/p>/);
  });

  it("breaks a line once for a Markdown hard break", () => {
    // The element is hidden because the newline kept after it already breaks the line.
    expect(render("Day 1  \nRead")).toContain('<p class="whitespace-pre-line [&amp;_br]:hidden">Day 1<br/>\nRead</p>');
  });

  it("never makes code bold, because only one weight is loaded", () => {
    expect(render("**`count`**")).toMatch(/<code class="[^"]*\bfont-normal\b/);
  });

  it("keeps reply headings below the page's own", () => {
    const html = render("# One\n\n## Two\n\n##### Five");

    expect(html).not.toMatch(/<h[12]/);
    expect(html).toMatch(/<h3[^>]*>One<\/h3>/);
    expect(html).toMatch(/<h4[^>]*>Five<\/h4>/);
  });

  it("shows raw HTML as text", () => {
    const html = render('<script>alert(1)</script>\n\nHi <img src="x" onerror="alert(1)">');

    expect(html).not.toMatch(/<script|<img/);
    expect(html).toContain("&lt;script&gt;");
  });

  it("opens links in a new tab without access to this one", () => {
    const html = render("[docs](https://example.com/a)");

    expect(html).toContain('href="https://example.com/a"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("leaves a javascript: link as plain words", () => {
    const html = render("[click me](javascript:alert(1))");

    expect(html).not.toMatch(/<a|javascript:/);
    expect(html).toContain("click me");
  });

  it("never loads an image", () => {
    const html = render("![a diagram](https://example.com/x.png)");

    expect(html).not.toMatch(/<img|example\.com/);
    expect(html).toContain("Image not shown: a diagram");
  });

  it("treats an unclosed fence as code", () => {
    const html = render("```js\nconst open = true;");

    expect(html).toMatch(/<pre[^>]*><code[^>]*>const open = true;/);
  });
});
