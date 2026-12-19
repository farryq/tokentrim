export interface TrimOptions {
  maxTokens?: number;
  collapseDuplicates?: boolean;
  trimStackTraces?: boolean;
  stripHtml?: boolean;
  trimJson?: boolean;
  maxStackFrames?: number;
}

export interface TrimResult {
  text: string;
  beforeTokens: number;
  afterTokens: number;
  savedTokens: number;
  savedPct: number;
  duplicateLinesCollapsed: number;
  stackFramesTrimmed: number;
  truncatedToBudget: boolean;
}

export function estimateTokens(text: string): number {
  return text.length === 0 ? 0 : Math.ceil(text.length / 3.8);
}

export function trimContext(input: string, options: TrimOptions = {}): TrimResult {
  const beforeTokens = estimateTokens(input);
  let text = input.replace(/\r\n/g, "\n");
  let duplicateLinesCollapsed = 0;
  let stackFramesTrimmed = 0;
  let truncatedToBudget = false;

  if (options.trimJson !== false) {
    const trimmedInput = text.trim();
    if ((trimmedInput.startsWith("{") && trimmedInput.endsWith("}")) || (trimmedInput.startsWith("[") && trimmedInput.endsWith("]"))) {
      try {
        const parsed: unknown = JSON.parse(trimmedInput);
        text = JSON.stringify(parsed);
      } catch {
        // leave non-JSON text untouched
      }
    }
  }

  if (options.stripHtml !== false && /<[a-z][\s\S]*?>/i.test(text)) {
    text = text
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t]{2,}/g, " ");
  }

  // Collapse consecutive blank lines
  text = text.replace(/\n{3,}/g, "\n\n");

  const lines = text.split("\n");
  const out: string[] = [];
  const maxFrames = options.maxStackFrames ?? 3;
  let stackRun = 0;
  let prevLine: string | null = null;
  let dupRun = 0;

  const flushDup = () => {
    if (dupRun > 0) {
      out.push(`... [repeated ${dupRun} more time(s)]`);
      duplicateLinesCollapsed += dupRun;
      dupRun = 0;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    // Trim verbose JS/Python stack trace frames beyond maxFrames
    if (options.trimStackTraces !== false && /^\s+(?:at\s+|File\s+")/.test(line)) {
      flushDup();
      stackRun++;
      if (stackRun <= maxFrames) {
        out.push(line);
      } else {
        stackFramesTrimmed++;
        if (stackRun === maxFrames + 1) {
          out.push("    ... [stack trace truncated by tokentrim]");
        }
      }
      prevLine = line;
      continue;
    }
    stackRun = 0;

    // Collapse consecutive duplicate log lines
    if (options.collapseDuplicates !== false && prevLine !== null && line === prevLine && line.trim() !== "") {
      dupRun++;
      continue;
    }
    flushDup();
    out.push(line);
    prevLine = line;
  }
  flushDup();

  text = out.join("\n").trim();

  if (options.maxTokens && options.maxTokens > 0 && estimateTokens(text) > options.maxTokens) {
    const maxChars = Math.max(40, Math.floor(options.maxTokens * 3.8));
    const headLen = Math.floor(maxChars * 0.65);
    const tailLen = Math.max(10, maxChars - headLen - 48);
    text = `${text.slice(0, headLen).trimEnd()}\n\n... [trimmed to fit ${options.maxTokens} token budget] ...\n\n${text.slice(-tailLen).trimStart()}`;
    truncatedToBudget = true;
  }

  const afterTokens = estimateTokens(text);
  const savedTokens = Math.max(0, beforeTokens - afterTokens);
  const savedPct = beforeTokens > 0 ? Number(((savedTokens / beforeTokens) * 100).toFixed(1)) : 0;

  return {
    text,
    beforeTokens,
    afterTokens,
    savedTokens,
    savedPct,
    duplicateLinesCollapsed,
    stackFramesTrimmed,
    truncatedToBudget,
  };
}
