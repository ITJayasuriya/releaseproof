import { constants } from "node:fs";
import { open, realpath, lstat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

import { JSON_LIMIT, COLLECTION_LIMIT, assertJsonDepth } from "./json.ts";
export { JSON_LIMIT, COLLECTION_LIMIT, assertJsonDepth } from "./json.ts";

// One reader owns a collection's cumulative budget; inputs are never discovered.
export async function localByteReader(directory: string) {
  const root = await realpath(directory);
  let total = 0;
  return async (name: string) => {
    if (
      isAbsolute(name) ||
      name.includes("\\") ||
      name.split("/").some((part) => !part || part === "." || part === "..")
    ) {
      throw new Error("Expected a relative file path without traversal");
    }
    const path = resolve(root, name);
    const rel = relative(root, path);
    if (rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
      throw new Error("File escapes collection root");
    }
    // Reject all symlinks, including ancestor links, rather than following aliases.
    let ancestor = root;
    for (const part of name.split("/")) {
      ancestor = resolve(ancestor, part);
      if ((await lstat(ancestor)).isSymbolicLink()) {
        throw new Error("Symlink inputs are unsupported");
      }
    }
    const handle = await open(
      path,
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
    try {
      const stat = await handle.stat();
      if (!stat.isFile()) throw new Error("Input must be a regular file");
      if (stat.size > JSON_LIMIT || total + stat.size > COLLECTION_LIMIT) {
        throw new Error("Input exceeds JSON or collection byte limit");
      }
      const chunks: Buffer[] = [];
      let size = 0;
      for (;;) {
        const chunk = Buffer.alloc(64 * 1024);
        const { bytesRead } = await handle.read(chunk);
        size += bytesRead;
        total += bytesRead;
        if (size > JSON_LIMIT || total > COLLECTION_LIMIT) {
          throw new Error("Input exceeds JSON or collection byte limit");
        }
        if (!bytesRead) break;
        chunks.push(chunk.subarray(0, bytesRead));
      }
      const bytes = Buffer.concat(chunks);
      return bytes;
    } finally {
      await handle.close();
    }
  };
}

// JSON and image inputs share the same path checks and cumulative byte budget.
export async function localJsonReader(directory: string) {
  const read = await localByteReader(directory);
  return async (name: string) => {
    const bytes = await read(name);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    assertJsonDepth(text);
    return { bytes, text };
  };
}
