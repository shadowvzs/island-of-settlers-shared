/**
 * Stable building catalog ids shared by the browser and backend. Saves and API snapshots store
 * these numeric ids: never renumber them.
 *
 * This is the const-object enum form because the API runs TypeScript in Node's strip-only mode,
 * which cannot execute TypeScript `enum` syntax. It gives the same named, typed values at runtime.
 */
export const BuildingType = Object.freeze({
  Headquarters: 0,
  Barracks: 1,
  Guardhouse: 2,
  Skinner: 3,
  Watchtower: 4,
  Vineyard: 5,
  Winery: 6,
  Monument: 7,
  Tannery: 8,
  Fortress: 9,
  GraniteMine: 10,
  CoalMine: 11,
  IronMine: 12,
  GoldMine: 13,
  LookoutTower: 14,
  Leatherworks: 15,
  Catapult: 16,
  Woodcutter: 17,
  Fishery: 18,
  Quarry: 19,
  Forester: 20,
  Slaughterhouse: 21,
  Hunter: 22,
  Brewery: 23,
  Armory: 24,
  Metalworks: 25,
  IronSmelter: 26,
  Charburner: 27,
  PigFarm: 28,
  Storehouse: 29,
  Mill: 31,
  Bakery: 32,
  Sawmill: 33,
  Mint: 34,
  Well: 35,
  Shipyard: 36,
  Farm: 37,
  Harbour: 39,
  MilitaryAcademy: 40,
  SmallResidence: 57,
  MediumResidence: 58,
  BigResidence: 59,
  FlaxFarm: 60,
  Weaver: 61,
  CommandersLodge: 62
} as const);

export type BuildingType = (typeof BuildingType)[keyof typeof BuildingType];
