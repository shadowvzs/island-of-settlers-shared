import assert from "node:assert/strict";
import test from "node:test";

import {
  CORE_CATEGORIES, CORE_DATA_FILES, entriesOfKind, entryByKey, grassEntries, TILE_MATERIAL_COUNT, tileEntries,
  tileEntryByKey, tileEntryByMaterial, tileEntryByVariant, tileMaterialEntries, tilePaintCode, tileVariantEntries,
  validateCatalog
} from "../src/catalog/index.ts";
import type { CatalogSource, ContentKind } from "../src/catalog/index.ts";
import { TERRAIN_GROUND_MATERIALS, TERRAIN_GROUND_VARIANTS } from "../src/catalog/terrain.ts";

const codesWith = (kind: ContentKind, entry: unknown) => {
  const raw = structuredClone({ categories: CORE_CATEGORIES, files: CORE_DATA_FILES }) as CatalogSource;
  return validateCatalog({ ...raw, files: [...raw.files, { entries: [entry], file: "t.json", kind }] })
    .map(issue => issue.code);
};

const tile = (key: string) => structuredClone(tileEntryByKey(key)!);

test("tiles: the nine materials keep the persisted material bytes and palette order", () => {
  assert.deepEqual(tileMaterialEntries().map(entry => [entry.key, entry.code]),
    TERRAIN_GROUND_MATERIALS.map((material, code) => [material, code]));
  assert.deepEqual(tileEntries().map(entry => entry.tile.order), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  for (const material of TERRAIN_GROUND_MATERIALS)
    assert.equal(tileEntryByMaterial(material)?.key, material);
  assert.equal(tileEntryByKey("grass")?.family, "tile.grass");
  assert.equal(tileEntryByKey("mineGravel")?.family, "tile.mine");
  assert.equal(tileEntryByKey("grass")?.icon?.path, "editor-icons/tile-grass.webp");
});

test("tiles: variants keep their append-only paint channels and have no material code", () => {
  assert.deepEqual(tileVariantEntries().map(entry => [entry.key, entry.tile.type === "variant" ? entry.tile.channel : -1]),
    TERRAIN_GROUND_VARIANTS.map((variant, channel) => [variant.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()),
      channel]));
  for (const variant of TERRAIN_GROUND_VARIANTS) assert.equal(tileEntryByVariant(variant)?.code, undefined);
  assert.deepEqual(tileEntries().slice(9).map(tilePaintCode), [9, 10, 11, 12, 13]);
  assert.equal(tilePaintCode(tileEntryByKey("mineGravel")!), 8);
  // Variant paint values stay stable even if a material entry is retired later.
  assert.equal(TILE_MATERIAL_COUNT, TERRAIN_GROUND_MATERIALS.length);
});

test("tiles: buildable is the 0/1/2 terrain policy", () => {
  assert.deepEqual(tileMaterialEntries().map(entry => [entry.key, entry.tile.buildable]), [
    ["grass", 1], ["lushGrass", 1], ["forestFloor", 1], ["dirt", 1], ["sand", 1],
    ["rock", 0], ["snow", 1], ["gravel", 1], ["mineGravel", 2]
  ]);
  assert.equal(tileEntryByKey("mineGravel")?.tile.type, "material");
});

test("tiles: the field-cover metadata keeps the old grassable list and tints", () => {
  const grassable = tileMaterialEntries().filter(entry => entry.tile.grassable).map(entry => entry.key);
  assert.deepEqual(grassable, ["grass", "lushGrass", "forestFloor"]);
  assert.deepEqual(tileMaterialEntries().flatMap(entry => entry.tile.coverTint ? [entry.key, entry.tile.coverTint] : []),
    ["grass", [0.84, 0.89, 0.56], "lushGrass", [0.68, 0.87, 0.47], "forestFloor", [0.5, 0.55, 0.36],
      "dirt", [0.78, 0.72, 0.48]]);
});

test("tiles: the generated gravel and decorative rock tiles opt out of their own generator policies", () => {
  assert.equal(tileEntryByKey("gravel")?.tile.generator?.randomPlacement, false);
  assert.equal(tileEntryByKey("mineGravel")?.tile.generator?.randomPlacement, false);
  assert.equal(tileEntryByKey("coarseStones")?.tile.generator?.randomPlacement, undefined);
  assert.equal(tileEntryByKey("rock")?.tile.generator?.randomPlacement, undefined);
  // Rock's structural mountain roles stay; only loose decorative rubble/talus is off.
  assert.equal(tileEntryByKey("rock")?.tile.generator?.decorative, false);
  assert.equal(tileEntryByKey("gravel")?.tile.generator?.decorative, undefined);
});

test("biome grass tuning lives on the existing plant cover entries, in mix order", () => {
  assert.deepEqual(grassEntries().map(entry => [entry.key, entry.code]), [
    ["forestGrass", 45], ["jungleGrass", 44], ["savannaGrass", 43]
  ]);
  assert.deepEqual(grassEntries().map(entry => entry.prop.grass!.order), [0, 1, 2]);
  assert.deepEqual(grassEntries().map(entry => entry.text.name.en), ["Forest grass", "Jungle grass", "Savanna grass"]);
  assert.deepEqual(entriesOfKind("plant").filter(entry => entry.prop.grass).length, 3);
  assert.equal(entryByKey("plant", "forestGrass")?.prop.grass?.variants, 8);
});

test("the validator refuses malformed tile payloads and grass tuning", () => {
  const grass = { ...tile("grass"), id: "tile:test", key: "test" };
  // The material vocabulary position is the persisted code: a clone keeps code 0 and only duplicates that code.
  assert.ok(!codesWith("tile", grass).includes("payload"));
  assert.ok(codesWith("tile", { ...grass, code: 9 }).includes("payload"));
  assert.ok(codesWith("tile", { ...grass, code: undefined }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...grass, id: "tile:test", key: "test", tile: { ...grass.tile, buildable: 3 }
  }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...grass, id: "tile:test", key: "test", tile: { ...grass.tile, buildable: undefined }
  }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...grass, id: "tile:test", key: "test", tile: { ...grass.tile, material: "lava" }
  }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...grass, id: "tile:test", key: "test", tile: { ...grass.tile, generator: { randomPlacement: "no" } }
  }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...grass, id: "tile:test", key: "test", tile: { ...grass.tile, generator: { decorative: "no" } }
  }).includes("payload"));

  // Gameplay policies: booleans, shares 0..1 and integer walk costs.
  for (const policy of [{ road: "no" }, { roughShare: 2 }, { treeMaxShare: -1 }, { walkCost: 1.5 }])
    assert.ok(codesWith("tile", { ...grass, tile: { ...grass.tile, ...policy } }).includes("payload"));
  assert.ok(!codesWith("tile", { ...grass, tile: { ...grass.tile, field: false, road: false } })
    .includes("payload"));
  const variant = { ...tile("coarseStones"), id: "tile:test", key: "test" };
  assert.deepEqual(codesWith("tile", variant), []);
  assert.ok(codesWith("tile", { ...variant, id: "tile:test", key: "test", code: 9 }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...variant, id: "tile:test", key: "test", tile: { ...variant.tile, channel: 1 }
  }).includes("payload"));
  assert.ok(codesWith("tile", {
    ...variant, id: "tile:test", key: "test", tile: { ...variant.tile, variant: "lava" }
  }).includes("payload"));

  const source = structuredClone(entryByKey("plant", "forestGrass")!);
  const forest = {
    ...source, code: 99, id: "plant:test", key: "test",
    prop: { ...source.prop, cover: { ...source.prop.cover!, paintValue: 99 } }
  };
  assert.deepEqual(codesWith("plant", forest), []);
  // The cover paint byte is map data: unique, 1..254, and recommended tiles must exist.
  const withCover = (cover: object) => ({ ...forest, prop: { ...forest.prop, cover: { ...forest.prop.cover, ...cover } } });
  assert.ok(codesWith("plant", withCover({ paintValue: 3 })).includes("duplicateCode"));
  assert.ok(codesWith("plant", withCover({ paintValue: 255 })).includes("payload"));
  assert.ok(codesWith("plant", withCover({ recommendedTiles: ["tile:lava"] })).includes("reference"));
  assert.ok(codesWith("plant", {
    ...forest, id: "plant:test", key: "test",
    prop: { ...forest.prop, layer: "worldProp" }
  }).includes("payload"));
  assert.ok(codesWith("plant", {
    ...forest, id: "plant:test", key: "test",
    prop: { ...forest.prop, grass: { ...forest.prop.grass, selection: 2 } }
  }).includes("payload"));
});
