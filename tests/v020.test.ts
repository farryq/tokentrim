import { describe, expect, it } from "vitest";
import { trimContext } from "../src/index.js";

describe("tokentrim v0.2.0 — JSON minification", () => {
  it("minifies pretty-printed JSON payloads to save tokens", () => {
    const pretty = JSON.stringify({ users: [{ id: 1, name: "Alice" }, { id: 2, name: "Bob" }], ok: true }, null, 2);
    const res = trimContext(pretty);
    expect(res.afterTokens).toBeLessThan(res.beforeTokens);
    expect(JSON.parse(res.text)).toEqual({ users: [{ id: 1, name: "Alice" }, { id: 2, name: "Bob" }], ok: true });
  });
});
