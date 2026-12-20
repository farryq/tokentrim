# tokentrim

[![npm version](https://img.shields.io/npm/v/@farryq/tokentrim.svg)](https://www.npmjs.com/package/@farryq/tokentrim)
[![CI](https://github.com/farryq/tokentrim/actions/workflows/ci.yml/badge.svg)](https://github.com/farryq/tokentrim/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency **LLM context & log trimmer** — collapse duplicate log lines, truncate verbose stack traces, strip HTML/script boilerplate, and fit outputs strictly within `--max-tokens` budgets.

## Quick Start

```bash
# Trim a log file and print compression stats
npx @farryq/tokentrim app.log --max-tokens 400 --stats

# Pipe straight from stdin
cat error.log | npx @farryq/tokentrim --stdin --max-tokens 300

# Run built-in demo
npx @farryq/tokentrim --demo
```

## GitHub Actions

```yaml
- uses: farryq/tokentrim@v0.4.0
  with:
    file: app.log
    max-tokens: "400"
    markdown-summary: "true"
```

## License

MIT © farryq
