import { isFiniteNumber, isPlainObject, isSafeCount } from "../../validation/index.ts";
import { checkContentText } from "./entry.ts";
import { checkFields, type FieldRules, isOneOf, optional, rule } from "./fields.ts";
import type { IssueSink } from "./issues.ts";
import type { PayloadCheck } from "./kinds.ts";

const EDITOR_RULES: FieldRules = {
  label: optional(isPlainObject, "A text { key, en }"),
  order: rule(isSafeCount, "A non-negative integer"),
  tool: rule(isOneOf(["doodad", "ore", "tree"]), "doodad, ore or tree")
};

const checkEditor = (value: unknown, path: string, sink: IssueSink) => {
  const editor = checkFields(value, path, sink, EDITOR_RULES, "{ order, tool, label? }");
  if (editor?.label !== undefined) checkContentText(editor.label, `${path}.label`, sink);
};

const GENERATOR_RULES: FieldRules = {
  randomPlacement: optional(value => typeof value === "boolean", "A boolean"),
  resourcePlacement: optional(isOneOf(["any", "none", "rocky"]), "any, none or rocky")
};

const checkGenerator = (value: unknown, path: string, sink: IssueSink) => {
  checkFields(value, path, sink, GENERATOR_RULES, "{ randomPlacement?, resourcePlacement? }");
};

const isRgb = (value: unknown) => Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
const isHeight = (value: unknown) => Array.isArray(value) && value.length === 2 && value.every(isFiniteNumber) &&
  (value[0] as number) <= (value[1] as number);
const isUnit = (value: unknown) => isFiniteNumber(value) && value >= 0 && value <= 1;

const GRASS_RULES: FieldRules = {
  dryTint: rule(isRgb, "An [r, g, b] colour"),
  height: rule(isHeight, "A [min, max] height range"),
  order: rule(isSafeCount, "A non-negative integer"),
  selection: rule(isUnit, "A number from 0 to 1"),
  shadowCasting: rule(value => typeof value === "boolean", "A boolean"),
  sway: rule(isFiniteNumber, "A finite number"),
  tint: rule(isRgb, "An [r, g, b] colour"),
  variants: rule(value => isSafeCount(value) && (value as number) > 0, "A positive integer"),
  windFlutter: rule(isFiniteNumber, "A finite number")
};

/** Paint bytes 1..254: 0 keeps the biome mix and 255 marks a grass-free cell. */
const isPaintValue = (value: unknown) => isSafeCount(value) && value >= 1 && value <= 254;
const isPositive = (value: unknown) => isFiniteNumber(value) && value > 0;
const isTileRefList = (value: unknown) => Array.isArray(value) &&
  value.every(item => typeof item === "string" && item.startsWith("tile:"));

const COVER_RULES: FieldRules = {
  fieldScale: optional(isPositive, "A positive number"),
  maxPaintedDensity: optional(value => isSafeCount(value) && (value as number) > 0, "A positive integer"),
  paintValue: rule(isPaintValue, "An integer from 1 to 254"),
  paintedScale: optional(isPositive, "A positive number"),
  recommendedTiles: optional(isTileRefList, "A list of tile:<key> ids")
};

const checkCover: PayloadCheck = (value, path, sink, context) => {
  const cover = checkFields(value, path, sink, COVER_RULES,
    "{ paintValue, fieldScale?, paintedScale?, maxPaintedDensity?, recommendedTiles? }");
  if (!Array.isArray(cover?.recommendedTiles)) return;
  for (const tile of cover.recommendedTiles as string[])
    if (!context.ids.has(tile)) sink.add("reference", `${path}.recommendedTiles`, `Unknown tile ${tile}`);
};

const PROP_RULES: FieldRules = {
  cover: optional(isPlainObject, "A cover paint block"),
  editor: optional(isPlainObject, "An editor tool choice"),
  generator: optional(isPlainObject, "A generator block"),
  grass: optional(isPlainObject, "A biome grass tuning block"),
  layer: rule(isOneOf(["adventure", "cover", "worldProp"]), "adventure, cover or worldProp")
};

/** Ground props: the persisted prop-kind byte is required; cover data and grass tuning only on cover plants. */
const checkProp: PayloadCheck = (payload, path, sink, context, entry) => {
  const fields = checkFields(payload, path, sink, PROP_RULES,
    "{ layer, cover?, editor?, generator?, grass? }");
  if (fields?.cover !== undefined) {
    checkCover(fields.cover, `${path}.cover`, sink, context, entry);
    if (fields.layer !== "cover") sink.add("payload", `${path}.cover`, "Only cover plants carry cover paint data");
  }
  if (fields?.editor !== undefined) checkEditor(fields.editor, `${path}.editor`, sink);
  if (fields?.generator !== undefined) checkGenerator(fields.generator, `${path}.generator`, sink);
  if (fields?.grass !== undefined) {
    checkFields(fields.grass, `${path}.grass`, sink, GRASS_RULES,
      "{ order, selection, tint, dryTint, height, sway, shadowCasting, variants, windFlutter }");
    if (fields.layer !== "cover")
      sink.add("payload", `${path}.grass`, "Only cover plants carry biome grass tuning");
  }
  if (!isSafeCount(entry.code)) sink.add("payload", path.replace(/\.prop$/, ".code"), "A prop byte is required");
};

const DEPOSIT_RULES: FieldRules = {
  editor: optional(isPlainObject, "An editor tool choice"),
  source: rule(isOneOf(["mineZone", "stoneBoulder"]), "mineZone or stoneBoulder")
};

/** Deposits: mine zone ores carry their `ORE` byte. */
const checkDeposit: PayloadCheck = (payload, path, sink, _context, entry) => {
  const fields = checkFields(payload, path, sink, DEPOSIT_RULES, "{ source, editor? }");
  if (fields?.editor !== undefined) checkEditor(fields.editor, `${path}.editor`, sink);
  if (fields?.source === "mineZone" && !isSafeCount(entry.code))
    sink.add("payload", path.replace(/\.deposit$/, ".code"), "A mine zone ore has its ORE byte");
};

const isMixPlants = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(item =>
  isPlainObject(item) && typeof item.plant === "string" && item.plant.startsWith("plant:") &&
  isFiniteNumber(item.weight) && item.weight > 0 && Object.keys(item).length === 2);

const COVER_MIX_RULES: FieldRules = {
  order: rule(isSafeCount, "A non-negative integer"),
  paintValue: rule(isPaintValue, "An integer from 1 to 254"),
  plants: rule(isMixPlants, "A non-empty list of { plant: plant:<key>, weight > 0 }"),
  recommendedTiles: optional(isTileRefList, "A list of tile:<key> ids")
};

/** Cover mixes: weighted cover plants that exist, recommended tiles that exist. */
const checkCoverMix: PayloadCheck = (payload, path, sink, context) => {
  const mix = checkFields(payload, path, sink, COVER_MIX_RULES, "{ order, paintValue, plants, recommendedTiles? }");
  if (Array.isArray(mix?.plants)) for (const { plant } of mix.plants as { plant: string }[])
    if (!context.ids.has(plant)) sink.add("reference", `${path}.plants`, `Unknown plant ${plant}`);
  if (Array.isArray(mix?.recommendedTiles)) for (const tile of mix.recommendedTiles as string[])
    if (!context.ids.has(tile)) sink.add("reference", `${path}.recommendedTiles`, `Unknown tile ${tile}`);
};

export const PROP_KIND_RULES = {
  coverMix: { check: checkCoverMix, payload: "coverMix" },
  deposit: { check: checkDeposit, payload: "deposit" },
  plant: { check: checkProp, payload: "prop" },
  shell: { check: checkProp, payload: "prop" },
  stone: { check: checkProp, payload: "prop" },
  tree: { check: checkProp, payload: "prop" }
} as const;
