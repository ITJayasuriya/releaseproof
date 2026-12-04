import { verifyScreenshotAssets } from "../evidence/verify-screenshot-assets.ts";
import { packetFileReader, type PacketFile } from "./packet-files.ts";

// Staging API only: callers must verify pixels before rendering images or comparisons.
export async function importScreenshotAssets(
  files: readonly PacketFile[],
  signal: AbortSignal,
) {
  const read = packetFileReader(files, signal, ["json", "png", "jpeg"]);
  const result = await verifyScreenshotAssets(
    await read("packet.json"),
    (path) => read(path.slice("assets/".length)),
  );
  signal.throwIfAborted();
  return result;
}
