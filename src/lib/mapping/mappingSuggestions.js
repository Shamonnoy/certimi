import { normalizeName, resolveCanonicalField } from "./columnNormalizer";
import { createEmptyMapping, validateMappingConfig } from "./mappingEngine";

export function generateMappingSuggestions(
  placeholders = [],
  headers = [],
  existingMappings = {}
) {
  const next = {};

  // Pre-compute normalized headers & canonical roles
  const headerMeta = headers.map((header) => {
    const norm = normalizeName(header);
    const canonical = resolveCanonicalField(norm);
    return { header, norm, canonical };
  });

  const findExactOrAliasColumn = (placeholderKey) => {
    const normKey = normalizeName(placeholderKey);
    const canonicalKey = resolveCanonicalField(normKey);

    // 1. Exact normalized match
    const exact = headerMeta.find((h) => h.norm === normKey);
    if (exact) return exact.header;

    // 2. Canonical alias match (only if placeholder itself resolves to a known canonical field)
    const aliasMatch = headerMeta.find((h) => h.canonical === canonicalKey);
    if (aliasMatch) return aliasMatch.header;

    return null;
  };

  for (const placeholder of placeholders) {
    const existing = existingMappings[placeholder];

    // Never overwrite user-defined mappings silently
    if (existing && existing.userDefined) {
      const validatedStatus = validateMappingConfig(existing, headers);
      next[placeholder] = {
        ...existing,
        status: validatedStatus,
      };
      continue;
    }

    const normPlaceholder = normalizeName(placeholder);
    const canonicalPlaceholder = resolveCanonicalField(normPlaceholder);

    // Try direct single-column match first
    const directCol = findExactOrAliasColumn(placeholder);
    if (directCol) {
      next[placeholder] = createEmptyMapping({
        type: "single",
        status: "suggested",
        sourceColumns: [directCol],
        userDefined: false,
      });
      continue;
    }

    // Composite detection for full_name when First Name + Last Name exist
    if (canonicalPlaceholder === "full_name") {
      const firstCol = headerMeta.find((h) => h.canonical === "first_name")?.header;
      const middleCol = headerMeta.find((h) => h.canonical === "middle_name")?.header;
      const lastCol = headerMeta.find((h) => h.canonical === "last_name")?.header;

      if (firstCol && lastCol) {
        const cols = middleCol ? [firstCol, middleCol, lastCol] : [firstCol, lastCol];
        next[placeholder] = createEmptyMapping({
          type: "composite",
          status: "suggested",
          sourceColumns: cols,
          separator: "space",
          userDefined: false,
        });
        continue;
      }
    }

    // Uncertain match -> leave unmapped (do not invent uncertain mappings)
    next[placeholder] = createEmptyMapping({
      type: "unmapped",
      status: "unmapped",
      userDefined: false,
    });
  }

  // Preserve any user-defined mappings for custom fields not currently in placeholders list
  for (const [key, cfg] of Object.entries(existingMappings)) {
    if (!next[key] && cfg && cfg.userDefined) {
      next[key] = {
        ...cfg,
        status: validateMappingConfig(cfg, headers),
      };
    }
  }

  return next;
}
