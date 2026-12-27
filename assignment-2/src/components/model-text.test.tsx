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
    expect(render("Day 1\nRead: 30 minutes")).toMatch(/<p class="whitespace-pre-line[^"]*">.*Day 1.*\nRead: 30 minutes<\/p>/);
  });

  it("sets a short first line apart as the section's name", () => {
    expect(render("Day 1\nRead: 30 minutes")).toMatch(/<p class="[^"]*not-first:mt-6[^"]*"><span class="font-semibold">Day 1<\/span>\nRead: 30 minutes<\/p>/);
  });

  it("leaves a first line with a label or a full sentence as it is", () => {
    const criterion = "Functionality: Creates a note and lists saved notes.\nObservation: The code saves it.";
    const task = "### Day 1\n\nLearn useState: 30 minutes\nPractice: 20 minutes";

    for (const text of [criterion, task, "It works.\nBut not yet", "Why though?\nBecause", "Well done!\nNext"]) {
      expect(render(text)).not.toContain('<span class="font-semibold">');
    }
  });

  it("still sets the real section names apart", () => {
    for (const title of ["Day 1", "Correctness", "Missing concepts", "Reasoning", "One concrete improvement"]) {
      expect(render(`${title}\nSome words.`)).toContain(`<span class="font-semibold">${title}</span>`);
    }
  });

  it("leaves a paragraph with a long first line as it is", () => {
    const sentence = "A closure keeps the variables of the scope that it was created in,\nlong after that scope has returned.";

    expect(render(sentence)).not.toContain("font-semibold");
  });

  it("keeps inline code and bold inside a section's name", () => {
    const html = render("Using `useState` in **React**\nPractice: 20 minutes");

    expect(html).toMatch(/<span class="font-semibold">Using <code[^>]*>useState<\/code> in <strong>React<\/strong><\/span>\nPractice/);
  });

  it("breaks a line once for a Markdown hard break", () => {
    // The element is hidden because the newline kept after it already breaks the line.
    expect(render("Day 1  \nRead")).toMatch(/<p class="whitespace-pre-line text-pretty \[&amp;_br\]:hidden[^"]*">.*Day 1<br\/>.*\nRead<\/p>/);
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
