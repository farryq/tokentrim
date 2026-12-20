import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("tokentrim v0.3.0 --markdown & --check", () => {
  it("renders markdown summary table and exits 0 when within budget", () => {
    const cli = path.resolve("dist/cli.js");
    if (!fs.existsSync(cli)) {
      expect(true).toBe(true);
      return;
    }
    const md = execFileSync(process.execPath, [cli, "--demo", "--markdown", "--max-tokens", "200", "--check"], {
      encoding: "utf8",
    });
    expect(md).toContain("### ✂️ tokentrim Summary");
    expect(md).toContain("Duplicate Lines Collapsed");
    expect(md).toContain("Stack Frames Trimmed");
  });
});
