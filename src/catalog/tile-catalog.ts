import { entriesOfKind, entryByKey } from "./loader.ts";
import type {
  EntryOfKind, GrassPlantEntry, TileEntry, TileMaterialData, TileVariantData
} from "./types/index.ts";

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
  ? tileMaterialEntries().length + entry.tile.channel
  : entry.code!;

const isGrassPlant = (entry: EntryOfKind<"plant">): entry is GrassPlantEntry<"plant"> =>
  entry.prop.grass !== undefined;

/** Biome grass plant entries (`prop.grass`) in mix order. */
export const grassEntries = (): readonly GrassPlantEntry<"plant">[] =>
  entriesOfKind("plant")
    .filter(isGrassPlant)
    .sort((first, second) => first.prop.grass.order - second.prop.grass.order);
