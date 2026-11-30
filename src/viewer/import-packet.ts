import { verifyAxePacket } from "../evidence/axe-packet.ts";
import { parseJson } from "../evidence/json.ts";
import { COLLECTION_LIMIT, JSON_LIMIT } from "../evidence/json.ts";
import { verifyLabPacket } from "../evidence/verify-packet.ts";

export type PacketFile = Pick<File, "name" | "size" | "arrayBuffer">;

// Directory picks and loose picks share generated basenames; no supplied path is opened.
export async function importPacket(
  files: readonly PacketFile[],
  signal: AbortSignal,
) {
  if (!files.length || files.length > 203)
    throw new Error("Select 1–203 packet JSON files");
  let total = 0;
  const selected = new Map<string, PacketFile>();
  for (const file of files) {
    if (file.name !== "packet.json" && !/^[a-f0-9]{64}\.json$/.test(file.name))
      throw new Error(
        "Select packet.json and its content-addressed JSON assets only",
      );
    if (selected.has(file.name))
      throw new Error("Duplicate filename in selection");
    total += file.size;
    if (file.size > JSON_LIMIT || total > COLLECTION_LIMIT)
      throw new Error("Selection exceeds 20 MiB per file or 100 MiB total");
    selected.set(file.name, file);
  }
  async function read(name: string) {
    signal.throwIfAborted();
    const file = selected.get(name);
    if (!file) throw new Error("Missing packet.json or required raw asset");
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    if (bytes.byteLength !== file.size)
      throw new Error("File size changed during import");
    return bytes;
  }
  const bytes = await read("packet.json");
  const manifest = parseJson(bytes);
  const readAsset = (path: string) => read(path.slice("assets/".length));
  const result =
    typeof manifest === "object" &&
    manifest !== null &&
    "kind" in manifest &&
    manifest.kind === "releaseproof-axe"
      ? { kind: "axe" as const, ...(await verifyAxePacket(bytes, readAsset)) }
      : { kind: "lab" as const, ...(await verifyLabPacket(bytes, readAsset)) };
  signal.throwIfAborted();
  return result;
}
