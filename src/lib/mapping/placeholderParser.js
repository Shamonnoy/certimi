const PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

export function findPlaceholderTokensInText(text) {
  if (!text || typeof text !== "string") return [];
  const tokens = [];
  const regex = new RegExp(PLACEHOLDER_REGEX.source, "g");
  let match;
  while ((match = regex.exec(text)) !== null) {
    tokens.push(match[1]);
  }
  return tokens;
}

export function extractPlaceholders(elements = []) {
  const seen = new Set();
  const ordered = [];
  for (const el of elements) {
    if (!el || !el.text) continue;
    const found = findPlaceholderTokensInText(el.text);
    for (const token of found) {
      if (!seen.has(token)) {
        seen.add(token);
        ordered.push(token);
      }
    }
  }
  return ordered;
}

export function getPlaceholderUsageMap(elements = []) {
  const usage = new Map();
  for (const el of elements) {
    if (!el || !el.text) continue;
    const found = findPlaceholderTokensInText(el.text);
    for (const token of found) {
      if (!usage.has(token)) {
        usage.set(token, []);
      }
      usage.get(token).push(el.id);
    }
  }
  return usage;
}
