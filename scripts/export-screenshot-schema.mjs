import { writeFile } from "node:fs/promises";
import { format } from "prettier";
import { z } from "zod";
import { screenshotCollectionSchema } from "../src/evidence/screenshot-schema.ts";
await writeFile(
  new URL("../schemas/screenshot-collection-v1.json", import.meta.url),
  await format(JSON.stringify(z.toJSONSchema(screenshotCollectionSchema)), {
    parser: "json",
  }),
);

const { screenshotPacketSchema } =
  await import("../src/evidence/screenshot-packet-schema.ts");
await writeFile(
  new URL("../schemas/screenshot-packet-v1.json", import.meta.url),
  await format(JSON.stringify(z.toJSONSchema(screenshotPacketSchema)), {
    parser: "json",
  }),
);
