import { writeFile } from "node:fs/promises";
import { format } from "prettier";
import { z } from "zod";
import { axePacketSchema } from "../src/evidence/axe-packet.ts";
import { axeCollectionSchema } from "../src/evidence/axe-collection-schema.ts";

for (const [name, schema] of [
  ["axe-packet-v1", axePacketSchema],
  ["axe-collection-v1", axeCollectionSchema],
]) {
  await writeFile(
    new URL(`../schemas/${name}.json`, import.meta.url),
    await format(JSON.stringify(z.toJSONSchema(schema)), { parser: "json" }),
  );
}
