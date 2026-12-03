import jpeg from "jpeg-js";
import { IMAGE_PIXEL_LIMIT } from "./screenshot-schema.ts";
import { JSON_LIMIT } from "./json.ts";

// Inspect the frame before allocating pixels; imported metadata never controls orientation.
export function readScreenshotJpeg(
  bytes: Buffer,
  declared: { width: number; height: number },
) {
  if (
    bytes.length > JSON_LIMIT ||
    bytes.length < 4 ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    throw new Error("Unsupported screenshot: expected bounded JPEG");
  let frame = false;
  let scanStart = 0;
  for (let offset = 2, count = 0; offset < bytes.length;) {
    if (++count > 4096 || bytes[offset++] !== 0xff)
      throw new Error("Invalid JPEG marker bounds");
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (offset + 2 > bytes.length) throw new Error("Truncated JPEG segment");
    const size = bytes.readUInt16BE(offset);
    if (size < 2 || offset + size > bytes.length)
      throw new Error("Invalid JPEG segment bounds");
    if (marker === 0xda) {
      scanStart = offset + size;
      break;
    }
    if (marker === 0xe1 || marker === 0xe2)
      throw new Error("Unsupported JPEG orientation or color profile metadata");
    if (marker === 0xc0) {
      if (frame || size < 8) throw new Error("Invalid JPEG frame");
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      const channels = bytes[offset + 7];
      if (
        bytes[offset + 2] !== 8 ||
        (channels !== 1 && channels !== 3) ||
        size !== 8 + 3 * channels
      )
        throw new Error(
          "Unsupported JPEG frame: require 8-bit grayscale or RGB",
        );
      if (
        !width ||
        !height ||
        width > 16384 ||
        height > 16384 ||
        width * height > IMAGE_PIXEL_LIMIT
      )
        throw new Error("JPEG exceeds dimension or 16 megapixel limit");
      if (width !== declared.width || height !== declared.height)
        throw new Error("JPEG dimensions differ from manifest");
      frame = true;
    } else if (
      marker !== undefined &&
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4].includes(marker)
    )
      throw new Error("Unsupported JPEG frame encoding");
    offset += size;
  }
  if (!frame || !scanStart) throw new Error("Missing JPEG frame or scan");
  // Single-scan baseline only: disallow later frames, scans or metadata.
  for (let offset = scanStart; offset < bytes.length - 2; offset++) {
    if (bytes[offset] !== 0xff) continue;
    while (bytes[offset + 1] === 0xff) offset++;
    const marker = bytes[++offset];
    if (
      marker !== 0 &&
      !(marker !== undefined && marker >= 0xd0 && marker <= 0xd7)
    )
      throw new Error("Unsupported JPEG: require single baseline scan");
  }
  try {
    const image = jpeg.decode(bytes, {
      formatAsRGBA: true,
      tolerantDecoding: false,
      maxResolutionInMP: 16,
      maxMemoryUsageInMB: 256,
    });
    if (
      image.width !== declared.width ||
      image.height !== declared.height ||
      image.data.length !== image.width * image.height * 4
    )
      throw new Error("Invalid decoded dimensions");
    return { width: image.width, height: image.height, data: image.data };
  } catch {
    throw new Error("Invalid or oversized JPEG image data");
  }
}
