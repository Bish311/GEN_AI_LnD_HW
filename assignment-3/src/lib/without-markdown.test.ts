import { describe, expect, it } from "vitest";
import { withoutMarkdown } from "./without-markdown";

describe("withoutMarkdown", () => {
  it("drops the marks a screen reader would spell out", () => {
    const text = "### Steps\n\n- A **closure** keeps `count`. See [the docs](https://example.com/a).\n> Note";

    expect(withoutMarkdown(text)).toBe("Steps\n\nA closure keeps count. See the docs.\nNote");
  });

  it("leaves code as written, closed fence or not", () => {
    expect(withoutMarkdown("```js\n- 2**8 `x`\n```\nafter")).toBe("- 2**8 `x`\n\nafter");
    expect(withoutMarkdown("```\n# not a heading")).toBe("# not a heading");
  });
});
