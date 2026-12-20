import fs from "node:fs";
import path from "node:path";
import { trimContext } from "./trim.js";

function argVal(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

function buildDemoInput(): string {
  const dup = "2026-12-20T00:58:01Z WARN Retrying upstream connection pool...\n".repeat(12);
  const stack =
    "Error: Connection timed out\n" +
    Array.from({ length: 14 }, (_, i) => `    at Handler.step${i} (/app/src/server.ts:${10 + i}:5)`).join("\n");
  return `${dup}\n${stack}\n\nFINAL_STATUS: recovered after retry`;
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    console.log(`tokentrim v0.3.0 — Compress logs, JSON, stack traces & HTML boilerplate to fit LLM token budgets

Usage:
  tokentrim <file> [--max-tokens 400] [--out <file>] [--no-json-minify] [--check] [--markdown] [--stats] [--json]
  cat app.log | tokentrim --stdin [--max-tokens 400] [--check] [--markdown] [--stats]
  tokentrim --demo [--max-tokens 200] [--check] [--markdown] [--json]`);
    return;
  }

  const maxRaw = argVal(args, "--max-tokens");
  const outPath = argVal(args, "--out") ?? argVal(args, "--output");
  const maxTokens = maxRaw && Number.isFinite(Number(maxRaw)) ? Number(maxRaw) : undefined;
  const isJson = args.includes("--json");
  const isMarkdown = args.includes("--markdown");
  const isCheck = args.includes("--check");
  const showStats = args.includes("--stats");

  let input: string;
  if (args.includes("--demo")) {
    input = buildDemoInput();
  } else if (args.includes("--stdin")) {
    input = fs.readFileSync(0, "utf8");
  } else {
    const flagsWithValues = new Set(["--max-tokens", "--out", "--output"]);
    const fileArg = args.find((a, i) => !a.startsWith("-") && !flagsWithValues.has(args[i - 1] ?? ""));
    if (!fileArg) {
      console.error("Error: provide <file>, --stdin, or --demo");
      process.exitCode = 2;
      return;
    }
    input = fs.readFileSync(path.resolve(fileArg), "utf8");
  }

  const res = trimContext(input, { maxTokens, trimJson: !args.includes("--no-json-minify") });
  if (outPath) {
    const dest = path.resolve(outPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, res.text + "\n", "utf8");
    console.log(`Wrote trimmed output (${res.beforeTokens} -> ${res.afterTokens} tok, saved ${res.savedPct}%) to ${outPath}`);
  } else if (isJson) {
    console.log(JSON.stringify(res, null, 2));
  } else if (isMarkdown) {
    const status = maxTokens !== undefined && res.afterTokens > maxTokens ? "⚠️ OVER BUDGET" : "✅ OK";
    console.log(
      [
        `### ✂️ tokentrim Summary — ${status}`,
        "",
        `| Metric | Value |`,
        `| :--- | ---: |`,
        `| **Before** | ${res.beforeTokens} tok |`,
        `| **After** | **${res.afterTokens} tok** |`,
        `| **Saved** | **${res.savedTokens} tok (${res.savedPct}%)** |`,
        `| **Duplicate Lines Collapsed** | ${res.duplicateLinesCollapsed} |`,
        `| **Stack Frames Trimmed** | ${res.stackFramesTrimmed} |`,
      ].join("\n")
    );
  } else {
    console.log(res.text);
    if (showStats || args.includes("--demo")) {
      console.error(
        `\ntokentrim: ${res.beforeTokens} -> ${res.afterTokens} tok (saved ${res.savedTokens} tok, ${res.savedPct}%) | dups collapsed=${res.duplicateLinesCollapsed} | stack frames trimmed=${res.stackFramesTrimmed}`
      );
    }
  }

  if (isCheck && maxTokens !== undefined && res.afterTokens > maxTokens) {
    process.exitCode = 1;
  }
}

main();
