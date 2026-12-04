export const JSON_LIMIT = 20 * 1024 * 1024;
export const COLLECTION_LIMIT = 100 * 1024 * 1024;

// Bound nesting before JSON.parse or a validator traverses untrusted structures.
export function assertJsonDepth(text: string) {
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (const char of text) {
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === "{" || char === "[") {
      if (++depth > 64) throw new Error("JSON nesting exceeds 64 levels");
    } else if (char === "}" || char === "]") depth--;
  }
}

export function parseJson(bytes: Uint8Array): unknown {
  if (bytes.byteLength > JSON_LIMIT)
    throw new Error("JSON exceeds 20 MiB limit");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assertJsonDepth(text);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Malformed JSON");
  }
}
