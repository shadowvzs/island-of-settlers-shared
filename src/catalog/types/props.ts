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

/** A ground prop: its `code` is the persisted prop-kind byte (`PROP`, `COVER`, `ADVENTURE_PROP`). */
export interface PropEntry extends ContentEntryBase<"plant" | "shell" | "stone" | "tree"> {
  code: number;
  prop: { editor?: EditorToolChoice; generator?: PropGenerator; grass?: PropGrassTuning; layer: PropLayer };
}

/** A plant entry that carries biome grass tuning (`prop.grass`). */
export type GrassPlantEntry<K extends PropEntry["kind"] = PropEntry["kind"]> =
  PropEntry & { kind: K; prop: PropEntry["prop"] & { grass: PropGrassTuning } };

/** A resource deposit: mine zone ores (`code` = `ORE` byte) and authored stone boulders (marble, …). */
export interface DepositEntry extends ContentEntryBase<"deposit"> {
  deposit: { editor?: EditorToolChoice; source: "mineZone" | "stoneBoulder" };
}
