// Essai ponctuel du parcours du wiki (cartes 229 et 230) : connexion de développement, modification publiée tout de suite,
// historique et retour à la version d'avant, recherche.
// Lancé depuis apps/site, qui a Playwright : node scripts/wiki-parcours.mjs
import { chromium } from "@playwright/test";

const BASE = process.env.WIKI_URL ?? "http://localhost:4201";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const step = (msg) => console.log(`- ${msg}`);

await page.goto(`${BASE}/connexion?callbackUrl=/competences/esquive/modifier`);
await page.fill("#dev-name", "admin");
await page.click("text=Entrer");
await page.waitForURL("**/competences/esquive/modifier", { timeout: 60000 });
step("connecté, formulaire de modification ouvert");
await page.fill('textarea[name="officialText"]', "Texte d'essai : une fois par tour, ce joueur peut relancer un jet d'Esquive raté. Voir [wiki=blocage]Blocage[/wiki].");
await page.fill("#rev-ref", "page 78 (essai)");
await page.fill("#rev-summary", "Essai du parcours");
await page.click("text=Publier");
await page.waitForURL("**/competences/esquive", { timeout: 60000 });
step("modification publiée tout de suite (carte 230)");
const text = await page.textContent("article");
step(`page publiée, texte présent : ${text.includes("Texte d'essai")}`);
step(`source affichée : ${text.includes("© Games Workshop")}`);
await page.screenshot({ path: "../../logs/wiki-shots/esquive-390.png", fullPage: true });
await page.goto(`${BASE}/competences/esquive/historique`);
step(`historique : ${(await page.textContent("main")).includes("Essai du parcours")}`);
await page.click("text=Annuler cette modification");
await page.getByRole("dialog").getByRole("button", { name: "Annuler cette modification" }).click();
await page.waitForURL("**/competences/esquive", { timeout: 60000 });
step(`modification annulée, texte d'essai retiré : ${!(await page.textContent("article")).includes("Texte d'essai")}`);
await page.goto(`${BASE}/recherche?q=relancer`);
step(`recherche « relancer » trouve Esquive : ${(await page.textContent("main")).includes("Esquive")}`);
await browser.close();
