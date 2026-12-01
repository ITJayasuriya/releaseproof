import { inflateSync } from "node:zlib";
import { PNG } from "pngjs";
import { IMAGE_PIXEL_LIMIT } from "./screenshot-schema.ts";
import { JSON_LIMIT } from "./json.ts";

// Narrow static PNG subset: reject interlacing before pngjs's unbounded inflate path.
export function readScreenshotPng(
  bytes: Buffer,
  declared: { width: number; height: number },
) {
  if (
    bytes.length > JSON_LIMIT ||
    bytes.length < 45 ||
    !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    throw new Error("Unsupported screenshot: expected bounded PNG");
  if (
    bytes.readUInt32BE(8) !== 13 ||
    bytes.toString("ascii", 12, 16) !== "IHDR"
  )
    throw new Error("Invalid PNG header");
  const width = bytes.readUInt32BE(16),
    height = bytes.readUInt32BE(20);
  if (
    !width ||
    !height ||
    width > 16384 ||
    height > 16384 ||
    width * height > IMAGE_PIXEL_LIMIT
  )
    throw new Error("PNG exceeds dimension or 16 megapixel limit");
  if (width !== declared.width || height !== declared.height)
    throw new Error("PNG dimensions differ from manifest");
  const channels = bytes[25] === 6 ? 4 : bytes[25] === 2 ? 3 : 0;
  if (
    bytes[24] !== 8 ||
    !channels ||
    bytes[26] !== 0 ||
    bytes[27] !== 0 ||
    bytes[28] !== 0
  )
    throw new Error("Unsupported PNG: require non-interlaced 8-bit RGB/RGBA");
  const compressed: Buffer[] = [];
  let ended = false,
    dataEnded = false;
  for (let offset = 33, count = 0; offset < bytes.length;) {
    if (++count > 4096 || offset + 12 > bytes.length)
      throw new Error("Invalid PNG chunk bounds");
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const end = offset + 12 + size;
    if (end > bytes.length) throw new Error("Truncated PNG chunk");
    if (type === "IDAT" && !dataEnded)
      compressed.push(bytes.subarray(offset + 8, end - 4));
    else if (
      type === "IEND" &&
      size === 0 &&
      compressed.length &&
      end === bytes.length
    )
      ended = true;
    else if (["sRGB", "gAMA", "pHYs"].includes(type))
      dataEnded = compressed.length > 0;
    else throw new Error("Unsupported PNG chunk or animation");
    offset = end;
  }
  if (!ended) throw new Error("Missing PNG end");
  // pngjs truncates excess inflated bytes; check exact scanline size first.
  const expected = (width * channels + 1) * height;
  try {
    if (
      inflateSync(Buffer.concat(compressed), { maxOutputLength: expected })
        .length !== expected
    )
      throw new Error("Invalid PNG scanlines");
    const decoded = PNG.sync.read(bytes, { checkCRC: true });
    if (
      decoded.width !== width ||
      decoded.height !== height ||
      decoded.data.length !== width * height * 4
    )
      throw new Error("Invalid decoded dimensions");
    return { width, height, data: decoded.data };
  } catch {
    throw new Error("Invalid or oversized PNG image data");
  }
}
