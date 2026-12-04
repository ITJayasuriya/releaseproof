import { verifyAxePacket } from "../evidence/axe-packet.ts";
import { parseJson } from "../evidence/json.ts";
import { verifyLabPacket } from "../evidence/verify-packet.ts";

import { packetFileReader, type PacketFile } from "./packet-files.ts";
export type { PacketFile } from "./packet-files.ts";

export async function importPacket(
  files: readonly PacketFile[],
  signal: AbortSignal,
) {
  const read = packetFileReader(files, signal, ["json"]);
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
