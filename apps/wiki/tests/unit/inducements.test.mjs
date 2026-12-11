// Coups de Pouce accessibles à une équipe (carte 231).
import { test } from "node:test";
import assert from "node:assert/strict";
import { inducementAccess } from "../../lib/inducements.ts";

const nurgle = { specialRules: ["Bagarreurs Brutaux", "Favoris de Nurgle"], apothecary: true };
const undead = { specialRules: ["Maîtres de la Non-vie"], apothecary: false };
const chaos = { specialRules: ["Favoris de (au choix : Khorne, Nurgle, Slaanesh, Tzeentch ou Chaos Universel)"], apothecary: true };

test("toute équipe, avec sa précision éventuelle", () => {
  assert.deepEqual(inducementAccess("Toute équipe", undead), { available: true, note: undefined });
  assert.equal(inducementAccess("Toute équipe (prix variable)", undead).note, "prix variable");
});

test("règle spéciale exigée, apothicaire, ligue à thème", () => {
  assert.equal(inducementAccess("Toute équipe avec la règle spéciale Favoris de Nurgle", nurgle).available, true);
  assert.equal(inducementAccess("Toute équipe avec la règle spéciale Favoris de Nurgle", undead).available, false);
  assert.equal(inducementAccess("Toute équipe qui peut embaucher un Apothicaire", undead).available, false);
  assert.equal(inducementAccess("Jolly Jouster Cup (ligue à thème, Spike! 19)", nurgle).available, false);
  assert.equal(inducementAccess(undefined, nurgle).available, false);
});

test("règle au choix : disponible sous condition", () => {
  assert.deepEqual(inducementAccess("Toute équipe avec la règle spéciale Favoris de Nurgle", chaos), { available: true, note: "si l'équipe choisit les Favoris de Nurgle" });
});
