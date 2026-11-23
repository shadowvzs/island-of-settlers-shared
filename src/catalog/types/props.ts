import type { ContentEntryBase, ContentText } from "./entry.ts";

/** Map editor tool that places the entry, its position in the tool list and an optional tool label. */
export interface EditorToolChoice {
  /** Tool label when it differs from the entry name (e.g. the doodad tool's "Small stone"). */
  label?: ContentText;
  order: number;
  tool: "animal" | "doodad" | "ore" | "tree";
}

/**
 * Where a prop kind lives: `worldProp` saved world prop bytes (gameplay objects), `cover` render-only field
 * cover and beach shells, `adventure` append-only render kinds of adventure maps.
 */
export type PropLayer = "adventure" | "cover" | "worldProp";

/**
 * Where a resource-guarantee pass may place a stone boulder: anywhere (`any`), only stony ground
 * (`rocky`: rock, dirt, gravel or mine ground) or nowhere (`none`). Random scatter and editor placement are
 * governed separately by `randomPlacement`, not by this field.
 */
export type ResourcePlacement = "any" | "none" | "rocky";

/** How world generation may use a prop kind; absent fields keep the engine default. */
export interface PropGenerator {
  /** False keeps the kind out of random generation; an editor choice may still place it. */
  randomPlacement?: boolean;
  /** Resource-guarantee placement policy for stone boulders (default `any`). */
  resourcePlacement?: ResourcePlacement;
}

/**
 * Field-cover tuning of a biome grass plant (`plant.cover`): the numbers the cover renderer and the generator's
 * biome mix read. The plant entry owns the persisted cover code and its name/icon; this block owns only tuning.
 */
export interface PropGrassTuning {
  /** Dry-season pull of the tint on open, dry ground. */
  dryTint: readonly [number, number, number];
  /** Authored high-LOD height range (world units). */
  height: readonly [number, number];
  /** Order in the biome mix and the cover registry (append-only, not a persisted byte). */
  order: number;
  /** Strongest share of accepted tufts this kind may take. */
  selection: number;
  /** Sun-shadow pass: tall savanna casts, low shade grass does not. */
  shadowCasting: boolean;
  /** Wind weight multiplier over the authored model's wind channel. */
  sway: number;
  /** Base instance-colour multiplier over the ground tint. */
  tint: readonly [number, number, number];
  /** Variants the authored grass model ships. */
  variants: number;
  /** Leaf flutter under the shared wind, for broad-bladed kinds. */
  windFlutter: number;
}

/**
 * Field-cover data of a cover plant (`layer: cover`): how the map editor paints it and how the field draws it.
 * `paintValue` is the per-cell map byte, so it is unique, stable and never reused for another plant.
 */
export interface PropCoverData {
  /** Field model scale over the authored mesh (default 1). */
  fieldScale?: number;
  /** Most painted tufts per cell; caps kinds whose one model is already a dense clump (default the editor max). */
  maxPaintedDensity?: number;
  /** Map-editor paint byte of the plant (1..254; 255 marks a grass-free cell). */
  paintValue: number;
  /** Extra scale of painted tufts over the field scale (default 1). */
  paintedScale?: number;
  /** Tiles (`tile:<key>`) the plant naturally belongs on: the map editor suggests them. */
  recommendedTiles?: readonly string[];
}

/** A ground prop: its `code` is the persisted prop-kind byte (`PROP`, `COVER`, `ADVENTURE_PROP`). */
export interface PropEntry extends ContentEntryBase<"plant" | "shell" | "stone" | "tree"> {
  code: number;
  prop: {
    cover?: PropCoverData;
    editor?: EditorToolChoice;
    generator?: PropGenerator;
    grass?: PropGrassTuning;
    layer: PropLayer;
  };
}

/** One member plant of a cover mix and its share weight. */
export interface CoverMixPlant {
  /** A cover plant id (`plant:<key>` with `prop.cover`). */
  plant: string;
  weight: number;
}

/**
 * A map-editor cover mix (`coverMix:<key>`): one paint brush that grows several cover plants together, each
 * tuft picking a member by weight. `paintValue` shares the cover plants' map paint byte space (unique).
 */
export interface CoverMixData {
  /** Editor palette position after the single plants, lower first. */
  order: number;
  paintValue: number;
  plants: readonly CoverMixPlant[];
  /** Tiles (`tile:<key>`) the mix naturally belongs on: the map editor suggests them. */
  recommendedTiles?: readonly string[];
}

export interface CoverMixEntry extends ContentEntryBase<"coverMix"> {
  coverMix: CoverMixData;
}

/** A cover plant entry that the map editor can paint (`prop.cover`). */
export type CoverPlantEntry = PropEntry & { kind: "plant"; prop: PropEntry["prop"] & { cover: PropCoverData } };

/** A plant entry that carries biome grass tuning (`prop.grass`). */
export type GrassPlantEntry<K extends PropEntry["kind"] = PropEntry["kind"]> =
  PropEntry & { kind: K; prop: PropEntry["prop"] & { grass: PropGrassTuning } };

/** A resource deposit: mine zone ores (`code` = `ORE` byte) and authored stone boulders (marble, …). */
export interface DepositEntry extends ContentEntryBase<"deposit"> {
  deposit: { editor?: EditorToolChoice; source: "mineZone" | "stoneBoulder" };
}
