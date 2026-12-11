// Pour qui joue un Star Player : ligue exacte, « Toute équipe », « Toute équipe sauf … ».
import { test } from "node:test";
import assert from "node:assert/strict";
import { isAnyTeamValue, playsForMatches, playsForTeam } from "../../lib/playsFor.ts";

test("ligue exacte, toute équipe, toute équipe sauf", () => {
  assert.equal(playsForMatches(["Ligue Sylvestre"], "Ligue Sylvestre"), true);
  assert.equal(playsForMatches(["Ligue Sylvestre"], "Clash du Chaos"), false);
  assert.equal(playsForMatches(["Toute équipe"], "Clash du Chaos"), true);
  assert.equal(playsForMatches(["Toute équipe sauf Spot de Sylvanie"], "Spot de Sylvanie"), false);
  assert.equal(playsForMatches(["Toute équipe sauf Spot de Sylvanie"], "Ligue Sylvestre"), true);
});

test("une équipe : l'une de ses ligues ou règles spéciales suffit", () => {
  assert.equal(playsForTeam(["Favoris de Nurgle"], ["Clash du Chaos", "Favoris de Nurgle"]), true);
  assert.equal(playsForTeam(["Favoris de Khorne"], ["Clash du Chaos", "Favoris de Nurgle"]), false);
});

test("les valeurs « Toute équipe » ne sont pas des ligues du menu", () => {
  assert.equal(isAnyTeamValue("Toute équipe"), true);
  assert.equal(isAnyTeamValue("Toute équipe sauf les équipes de Nains"), true);
  assert.equal(isAnyTeamValue("Ligue Sylvestre"), false);
});
