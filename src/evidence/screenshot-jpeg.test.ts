import { expect, it } from "vitest";
import jpeg from "jpeg-js";
import { readScreenshotJpeg } from "./screenshot-jpeg";
import { JSON_LIMIT } from "./json";
const dimensions = { width: 4, height: 4 };
const bytes = jpeg.encode(
  { ...dimensions, data: Buffer.alloc(64, 255) },
  90,
).data;
it("decodes bounded JPEG pixels with opaque alpha", () => {
  const result = readScreenshotJpeg(bytes, dimensions);
  expect(result).toMatchObject(dimensions);
  expect(result.data).toHaveLength(64);
  expect([...result.data].every((value) => value === 255)).toBe(true);
});
it("checks dimensions and allocation bounds before decoding", () => {
  expect(() => readScreenshotJpeg(bytes, { width: 5, height: 4 })).toThrow(
    /dimensions/,
  );
  const huge = Buffer.from(bytes);
  const sof = huge.indexOf(Buffer.from([0xff, 0xc0]));
  expect(sof).toBeGreaterThan(0);
  huge.writeUInt16BE(16384, sof + 5);
  huge.writeUInt16BE(16384, sof + 7);
  expect(() => readScreenshotJpeg(huge, dimensions)).toThrow(/limit/);
  expect(() =>
    readScreenshotJpeg(Buffer.alloc(JSON_LIMIT + 1), dimensions),
  ).toThrow(/bounded JPEG/);
});
it("rejects metadata that could change displayed orientation or colors", () => {
  for (const marker of [0xe1, 0xe2]) {
    const tagged = Buffer.concat([
      bytes.subarray(0, 2),
      Buffer.from([0xff, marker, 0, 2]),
      bytes.subarray(2),
    ]);
    expect(() => readScreenshotJpeg(tagged, dimensions)).toThrow(/metadata/);
  }
});
it("rejects malformed, truncated, unsupported and payload-bearing data without echoing it", () => {
  for (const bad of [
    Buffer.from("PRIVATE_SECRET"),
    bytes.subarray(0, -1),
    Buffer.concat([bytes, Buffer.from("extra")]),
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0xff, 0xff, 0xff, 0xd9]),
  ]) {
    expect(() => readScreenshotJpeg(bad, dimensions)).toThrow(/JPEG/);
    try {
      readScreenshotJpeg(bad, dimensions);
    } catch (error) {
      expect(String(error)).not.toContain("PRIVATE_SECRET");
    }
  }
  const corrupt = Buffer.from(bytes);
  corrupt[corrupt.indexOf(Buffer.from([0xff, 0xc0])) + 2] = 0;
  corrupt[corrupt.indexOf(Buffer.from([0xff, 0xc0])) + 3] = 2;
  expect(() => readScreenshotJpeg(corrupt, dimensions)).toThrow(/frame/);
});

it("rejects progressive, multi-scan, non-RGB and late metadata encodings", () => {
  const sof = bytes.indexOf(Buffer.from([0xff, 0xc0]));
  const progressive = Buffer.from(bytes);
  progressive[sof + 1] = 0xc2;
  expect(() => readScreenshotJpeg(progressive, dimensions)).toThrow(/encoding/);
  const cmyk = Buffer.from(bytes);
  cmyk[sof + 9] = 4;
  expect(() => readScreenshotJpeg(cmyk, dimensions)).toThrow(
    /grayscale or RGB/,
  );
  for (const marker of [0xda, 0xe1, 0xe2, 0xc0]) {
    const late = Buffer.concat([
      bytes.subarray(0, -2),
      Buffer.from([0xff, marker, 0, 2]),
      bytes.subarray(-2),
    ]);
    expect(() => readScreenshotJpeg(late, dimensions)).toThrow(
      /single baseline scan/,
    );
  }
});
