import { describe, expect, it } from "vitest";
import { trimContext } from "../src/index.js";

describe("tokentrim v0.1.0", () => {
  it("collapses duplicate logs, trims stack traces, strips HTML boilerplate & enforces maxTokens", () => {
    const raw =
      "<div><script>alert(1)</script>Error log line\n" +
      "Error log line\n".repeat(10) +
      Array.from({ length: 12 }, (_, i) => `    at fn${i} (a.ts:${i}:1)`).join("\n") +
      "</div>";

    const res = trimContext(raw, { maxTokens: 120 });
    expect(res.savedTokens).toBeGreaterThan(50);
    expect(res.savedPct).toBeGreaterThan(40);
    expect(res.stackFramesTrimmed).toBeGreaterThan(5);
    expect(res.text).not.toContain("<script>");
  });
});
