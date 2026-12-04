import {
  lstat,
  mkdir,
  mkdtemp,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from "node:path";
import { COLLECTION_LIMIT, JSON_LIMIT } from "./local-files.ts";
function contains(root: string, path: string) {
  const rel = relative(root, path);
  return (
    rel === "" ||
    (!isAbsolute(rel) && !rel.startsWith(`..${sep}`) && rel !== "..")
  );
}

export async function packetOutput(
  baselineDirectory: string,
  candidateDirectory: string,
  outputDirectory: string,
) {
  const roots = [
    await realpath(baselineDirectory),
    await realpath(candidateDirectory),
  ];
  const output = resolve(
    await realpath(dirname(resolve(outputDirectory))),
    basename(resolve(outputDirectory)),
  );
  for (const root of roots) {
    if (contains(root, output) || contains(output, root))
      throw new Error("Output must not overlap either input directory");
  }
  return output;
}
export async function writePacket(
  output: string,
  json: string,
  assets: ReadonlyMap<string, Uint8Array>,
) {
  if (Buffer.byteLength(json) > JSON_LIMIT)
    throw new Error("Packet manifest exceeds 20 MiB limit");
  for (const [name, bytes] of assets) {
    if (bytes.byteLength > JSON_LIMIT)
      throw new Error("Packet asset exceeds 20 MiB limit");
    if (!/^[a-f0-9]{64}\.(json|png|jpeg)$/.test(name))
      throw new Error(
        "Asset name must be a SHA-256 with a supported extension",
      );
  }
  const total =
    Buffer.byteLength(json) +
    [...assets.values()].reduce((sum, bytes) => sum + bytes.length, 0);
  if (total > COLLECTION_LIMIT) throw new Error("Packet exceeds 100 MiB limit");
  // Sibling lock serializes cooperating builders. Input/output parents must be stable.
  const lock = `${output}.releaseproof-lock`;
  await mkdir(lock);
  let staging: string | undefined;
  try {
    try {
      await lstat(output);
      throw new Error("Output already exists; choose a new directory");
    } catch (error) {
      if (!(
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ))
        throw error;
    }
    staging = await mkdtemp(`${output}.staging-`);
    await mkdir(resolve(staging, "assets"));
    for (const [name, bytes] of assets)
      await writeFile(resolve(staging, "assets", name), bytes, {
        flag: "wx",
      });
    await writeFile(resolve(staging, "packet.json"), json, { flag: "wx" });
    await rename(staging, output);
    staging = undefined;
  } finally {
    if (staging) await rm(staging, { recursive: true, force: true });
    await rm(lock, { recursive: true });
  }
}
