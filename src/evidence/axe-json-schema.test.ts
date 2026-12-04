import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { z } from "zod";
import { axePacketSchema } from "./axe-packet";
import { axeCollectionSchema } from "./axe-collection-schema";

it.each([
  ["axe-packet-v1", axePacketSchema],
  ["axe-collection-v1", axeCollectionSchema],
] as const)(
  "keeps %s structural JSON Schema aligned with the runtime contract",
  (name, schema) => {
    const exported = JSON.parse(
      readFileSync(
        new URL(`../../schemas/${name}.json`, import.meta.url),
        "utf8",
      ),
    );
    expect(exported).toEqual(z.toJSONSchema(schema));
    expect(exported.additionalProperties).toBe(false);
    expect(exported.properties.schemaVersion.const).toBe(1);
  },
);
