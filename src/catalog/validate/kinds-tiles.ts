import { isFiniteNumber, isPlainObject, isSafeCount } from "../../validation/index.ts";
import { TILE_BUILDABLE } from "../types/tile-entry.ts";
import { TERRAIN_GROUND_MATERIALS, TERRAIN_GROUND_VARIANTS } from "../terrain.ts";
import { checkFields, type FieldRules, isOneOf, optional, rule } from "./fields.ts";
import type { IssueSink } from "./issues.ts";
import type { PayloadCheck } from "./kinds.ts";

const isRgb = (value: unknown) =>
  Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);

const GENERATOR_RULES: FieldRules = {
  decorative: optional(value => typeof value === "boolean", "A boolean"),
  randomPlacement: optional(value => typeof value === "boolean", "A boolean")
};

const checkGenerator = (value: unknown, path: string, sink: IssueSink) => {
  checkFields(value, path, sink, GENERATOR_RULES, "{ randomPlacement?, decorative? }");
};

const MATERIAL_RULES: FieldRules = {
  buildable: rule(isOneOf(Object.values(TILE_BUILDABLE)), "0 (none), 1 (normal) or 2 (mine)"),
  coverTint: optional(isRgb, "An [r, g, b] colour"),
  generator: optional(isPlainObject, "A generator block"),
  grassable: optional(value => typeof value === "boolean", "A boolean"),
  material: rule(isOneOf(TERRAIN_GROUND_MATERIALS), "A ground material"),
  order: rule(isSafeCount, "A non-negative integer"),
  type: rule(isOneOf(["material"]), "material")
};
const VARIANT_RULES: FieldRules = {
  channel: rule(isSafeCount, "A non-negative integer"),
  generator: optional(isPlainObject, "A generator block"),
  order: rule(isSafeCount, "A non-negative integer"),
  type: rule(isOneOf(["variant"]), "variant"),
  variant: rule(isOneOf(TERRAIN_GROUND_VARIANTS), "A ground variant")
};

/**
 * Tile entries: a splat material (its `code` is the persisted material byte) or a render-only variant (no code;
 * its `channel` is the append-only paint channel). Material and variant vocabulary positions are the persisted
 * values, so the validator keeps them 1:1.
 */
const checkTile: PayloadCheck = (payload, path, sink, _context, entry) => {
  if (!isPlainObject(payload)) {
    sink.add("payload", path, "A tile payload is { type: material | variant }");
    return;
  }
  if (payload.type === "variant") {
    const fields = checkFields(payload, path, sink, VARIANT_RULES, "{ type: variant, variant, channel, order }");
    if (fields?.generator !== undefined) checkGenerator(fields.generator, `${path}.generator`, sink);
    if (entry.code !== undefined)
      sink.add("payload", path.replace(/\.tile$/, ".code"), "A render-only variant has no material code");
    if (isSafeCount(fields?.channel) && fields.channel !== TERRAIN_GROUND_VARIANTS.indexOf(
      fields.variant as (typeof TERRAIN_GROUND_VARIANTS)[number]
    )) sink.add("payload", `${path}.channel`, "The channel must be the variant's vocabulary position");
    return;
  }
  const fields = checkFields(payload, path, sink, MATERIAL_RULES, "{ type: material, material, buildable, order, … }");
  if (fields?.generator !== undefined) checkGenerator(fields.generator, `${path}.generator`, sink);
  if (!isSafeCount(entry.code)) {
    sink.add("payload", path.replace(/\.tile$/, ".code"), "A tile paint code is required");
    return;
  }
  if (entry.code !== TERRAIN_GROUND_MATERIALS.indexOf(fields?.material as (typeof TERRAIN_GROUND_MATERIALS)[number]))
    sink.add("payload", path.replace(/\.tile$/, ".code"), "The code must be the material's vocabulary position");
};

export const TILE_KIND_RULES = {
  tile: { check: checkTile, payload: "tile" }
} as const;
