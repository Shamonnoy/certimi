import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const SRC_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src"
);

function resolveWithExtension(candidatePath) {
  if (existsSync(candidatePath) && !candidatePath.endsWith(path.sep)) {
    return candidatePath;
  }
  if (existsSync(`${candidatePath}.js`)) {
    return `${candidatePath}.js`;
  }
  if (existsSync(`${candidatePath}.mjs`)) {
    return `${candidatePath}.mjs`;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const rel = specifier.slice(2);
    const resolved = resolveWithExtension(path.join(SRC_ROOT, rel));
    if (resolved) {
      return nextResolve(pathToFileURL(resolved).href, context);
    }
  }

  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const ext = path.extname(specifier);
    if (!ext) {
      const resolved = resolveWithExtension(path.resolve(parentDir, specifier));
      if (resolved) {
        return nextResolve(pathToFileURL(resolved).href, context);
      }
    }
  }

  return nextResolve(specifier, context);
}
