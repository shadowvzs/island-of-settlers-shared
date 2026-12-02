import assert from "node:assert/strict";
import test from "node:test";

import {
  isBuildingAvailability, isDepositBanned, isHomeBuildingRules, isWareAllowed, narrowBuildingAvailability
} from "../src/game-settings/building-availability.ts";

test("ware and deposit bans are unique a-z key lists", () => {
  assert.ok(isBuildingAvailability({ bannedDeposits: ["ironOre", "marbleDeposit"], bannedWares: ["beer", "wine"] }));
  assert.ok(!isBuildingAvailability({ bannedWares: ["wine", "beer"] }));
  assert.ok(!isBuildingAvailability({ bannedWares: ["beer", "beer"] }));
  assert.ok(!isBuildingAvailability({ bannedDeposits: [""] }));
  assert.ok(!isBuildingAvailability({ bannedDeposits: [1] }));
  assert.ok(isHomeBuildingRules({ bannedWares: ["sword"], unlockAll: true }));
});

test("isWareAllowed combines the ware bans and the material tier", () => {
  const rules = { bannedWares: ["beer"], tier: 2 };
  assert.equal(isWareAllowed(rules, "beer"), false);
  assert.equal(isWareAllowed(rules, "bread"), true);
  assert.equal(isWareAllowed(rules, "marble"), true);
  assert.equal(isWareAllowed(rules, "granite"), false);
  assert.equal(isWareAllowed(undefined, "granite"), true);
  assert.equal(isDepositBanned({ bannedDeposits: ["goldOre"] }, "goldOre"), true);
  assert.equal(isDepositBanned(undefined, "goldOre"), false);
});

test("narrowing unites the ware and deposit bans", () => {
  const narrowed = narrowBuildingAvailability({ bannedWares: ["wine"] },
    { bannedDeposits: ["ironOre"], bannedWares: ["beer", "wine"] });
  assert.deepEqual(narrowed, { bannedDeposits: ["ironOre"], bannedWares: ["beer", "wine"] });
});
