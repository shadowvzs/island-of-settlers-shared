import { entriesOfKind, entryByKey } from "./loader.ts";
import { TERRAIN_GROUND_MATERIALS } from "./terrain.ts";
import type {
  CoverMixEntry, CoverPlantEntry, EntryOfKind, GrassPlantEntry, TileEntry, TileMaterialData, TileVariantData
} from "./types/index.ts";

/**
 * Stable material-paint count. Never derive this from the active entries: retiring a material
 * would otherwise renumber every variant paint value in saved maps.
 */
export const TILE_MATERIAL_COUNT = TERRAIN_GROUND_MATERIALS.length;

/** Active tile entries: splat ground materials and render-only paint variants. */
export const tileEntries = (): readonly TileEntry[] =>
  [...entriesOfKind("tile")].sort((first, second) => first.tile.order - second.tile.order);

/** Splat ground materials of the tile catalog, in palette order. */
export const tileMaterialEntries = (): readonly (TileEntry & { tile: TileMaterialData })[] =>
  tileEntries().filter((entry): entry is TileEntry & { tile: TileMaterialData } => entry.tile.type === "material");

/** Render-only ground variants of the tile catalog, in palette order. */
export const tileVariantEntries = (): readonly (TileEntry & { tile: TileVariantData })[] =>
  tileEntries().filter((entry): entry is TileEntry & { tile: TileVariantData } => entry.tile.type === "variant");

/** A tile entry by its persisted key (`grass`, `coarseStones`). */
export const tileEntryByKey = (key: string): TileEntry | undefined =>
  entryByKey("tile", key) as TileEntry | undefined;

/** A material tile by its ground-material vocabulary id. */
export const tileEntryByMaterial = (material: TileMaterialData["material"]): TileEntry | undefined =>
  tileMaterialEntries().find(entry => entry.tile.material === material);

/** A render-only tile by its variant vocabulary id. */
export const tileEntryByVariant = (variant: TileVariantData["variant"]): TileEntry | undefined =>
  tileVariantEntries().find(entry => entry.tile.variant === variant);

/**
 * The map editor's paint value of a tile: the splat material byte for materials, or the material count plus the
 * variant channel. The channel is append-only, so adding a material never renumbers a saved variant paint.
 */
export const tilePaintCode = (entry: TileEntry): number => entry.tile.type === "variant"
  ? TILE_MATERIAL_COUNT + entry.tile.channel
  : entry.code!;

const isCoverPlant = (entry: EntryOfKind<"plant">): entry is CoverPlantEntry => entry.prop.cover !== undefined;

/** Cover plants the map editor can paint (`prop.cover`), in their editor order. */
export const coverPlantEntries = (): readonly CoverPlantEntry[] =>
  entriesOfKind("plant")
    .filter(isCoverPlant)
    .sort((first, second) => (first.prop.editor?.order ?? 0) - (second.prop.editor?.order ?? 0));

/** Map-editor cover mixes, in their editor order. */
export const coverMixEntries = (): readonly CoverMixEntry[] =>
  [...entriesOfKind("coverMix")].sort((first, second) => first.coverMix.order - second.coverMix.order);

const isGrassPlant = (entry: EntryOfKind<"plant">): entry is GrassPlantEntry<"plant"> =>
  entry.prop.grass !== undefined;

/** Biome grass plant entries (`prop.grass`) in mix order. */
export const grassEntries = (): readonly GrassPlantEntry<"plant">[] =>
  entriesOfKind("plant")
    .filter(isGrassPlant)
    .sort((first, second) => first.prop.grass.order - second.prop.grass.order);
