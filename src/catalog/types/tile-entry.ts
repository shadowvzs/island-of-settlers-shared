import type { TerrainGroundMaterial, TerrainGroundVariant } from "../terrain.ts";
import type { ContentEntryBase } from "./entry.ts";

/** Terrain building policy: no building, normal buildings, or mine-class buildings. */
export const TILE_BUILDABLE = { none: 0, normal: 1, mine: 2 } as const;
export type TileBuildable = (typeof TILE_BUILDABLE)[keyof typeof TILE_BUILDABLE];

/** How the world generator may use a tile; absent fields keep the engine default. */
export interface TileGenerator {
  /**
   * False skips the loose decorative rock of the rock layer (rubble, outcrop boulders and pebbles/talus). The
   * structural mountain rock (slabs, plates, lips, masses) and the terrain/material itself stay.
   */
  decorative?: boolean;
  /**
   * False keeps the tile out of random/decorative generation. Structural terrain rules (the rock of a mountain,
   * sand of a beach, mine gravel of an ore deposit) and editor paint are separate and stay.
   */
  randomPlacement?: boolean;
}

/** One splat ground material: its persisted material byte, field-cover tint and palette position. */
export interface TileMaterialData {
  /** 0 = no building, 1 = normal buildings, 2 = mine-class buildings. */
  buildable: TileBuildable;
  /** Field-cover colour multiplier on this ground (the old GROUND_TINTS values). */
  coverTint?: readonly [number, number, number];
  generator?: TileGenerator;
  /** Field cover grows on this material (the old COVER_GROUNDS list). */
  grassable?: boolean;
  material: TerrainGroundMaterial;
  /** Palette position, lower first. */
  order: number;
  type: "material";
}

/** One render-only ground variant painted over a material; its channel is append-only (save data). */
export interface TileVariantData {
  /** Paint channel of the variant, counted after the splat materials. Never reorder. */
  channel: number;
  generator?: TileGenerator;
  /** Palette position, lower first. */
  order: number;
  type: "variant";
  variant: TerrainGroundVariant;
}

export type TileData = TileMaterialData | TileVariantData;

/**
 * A tile catalog entry: a splat ground material (`code` = persisted material byte) or a render-only paint variant
 * (`channel` = append-only paint channel, no material code).
 */
export type TileEntry = ContentEntryBase<"tile"> & { tile: TileData };
