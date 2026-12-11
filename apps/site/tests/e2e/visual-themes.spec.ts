/**
 * Non-régression visuelle P4 (épic E05) : pages clés et modale de signalement, dans les 4 thèmes représentatifs
 * `E2E_CAPTURE_THEMES` depuis la carte 212 (les autres thèmes sont vérifiés par le test de contraste).
 * Captures de référence prises avant la migration vers packages/ui, comparées au pixel après chaque carte.
 * Captures Windows : comparaison locale uniquement (rendu des polices différent sous Linux en CI).
 */
import { test, expect, type Page } from "@playwright/test";
import { E2E, E2E_CAPTURE_THEMES, loginAs, themedBannedId, themedModoId } from "./fixtures";

const REPORT_BUTTON = "button:has(svg.lucide-triangle-alert)";
const THEMES = E2E_CAPTURE_THEMES;

async function useTheme(page: Page, theme: string) {
  // Le thème vient du cookie commun `bbfrance_theme`, lu par le serveur (option A du 11/12/2026)
  await page.context().addCookies([{ name: "bbfrance_theme", value: theme, url: test.info().project.use.baseURL ?? "http://localhost:3000" }]);
  await page.addInitScript(() => {
    // Le bandeau cookies apparaît après 1,5 s et faussait les captures selon le timing
    localStorage.setItem("bbfrance_cookie_consent", "accepted");
  });
  await page.setViewportSize({ width: 1280, height: 900 });
}

test.describe("rendu des thèmes", () => {
  test.skip(!!process.env.CI, "captures de référence locales (Windows)");

  for (const theme of THEMES) {
    test(`accueil et forum, thème ${theme}`, async ({ page }) => {
      await useTheme(page, theme);
      for (const [name, path] of [["accueil", "/"], ["forum", "/forum"]]) {
        await page.goto(path, { waitUntil: "networkidle" });
        // Carte 148 : la liste des prochains tournois de l'accueil dépend des tournois laissés par les autres tests et
        // du cache de l'accueil (60 secondes) ; elle est masquée (rectangle uni) pour que la capture n'en dépende pas.
        // Carte 221 : les dates relatives (« il y a 5 minutes ») changent à chaque lancement ; elles sont masquées aussi.
        const mask = [page.getByText(/^(.*· )?il y a /), ...(name === "accueil" ? [page.getByRole("region", { name: "Prochains tournois" })] : [])];
        await expect(page).toHaveScreenshot(`${name}-${theme}.png`, { animations: "disabled", maxDiffPixelRatio: 0.001, mask });
      }
    });

    test(`modale de signalement, thème ${theme}`, async ({ page }) => {
      await useTheme(page, theme);
      // Membre connecté : c'est le thème de son profil qui s'affiche (carte 051), d'où un modérateur par thème
      await loginAs(page, themedModoId(theme));
      await page.goto(`/forum/topic/${E2E.topicId}`, { waitUntil: "networkidle" });
      await page.locator(REPORT_BUTTON).filter({ visible: true }).first().click();
      // Carte 088 : la fenêtre est construite avec le composant Sheet ; elle est repérée par son rôle et son titre
      const modal = page.getByRole("dialog", { name: "Signaler un contenu" });
      await expect(modal).toBeVisible();
      // La modale est translucide : attendre que la page derrière (images, polices) soit stable
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      // Neutralise le focus automatique (anneau de focus) pour comparer uniquement le rendu
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.mouse.move(0, 0);
      await expect(modal).toHaveScreenshot(`signalement-${theme}.png`, { animations: "disabled", maxDiffPixelRatio: 0.001 });
    });

    test(`page des bannis sur téléphone, thème ${theme}`, async ({ page }) => {
      // Carte 058 : la page des bannis n'utilise que des variables de thème. Membre connecté : le thème de son
      // profil s'affiche, d'où un membre banni par thème, préparé une fois pour toutes par globalSetup (carte 067)
      await useTheme(page, theme);
      await page.setViewportSize({ width: 390, height: 844 });
      await loginAs(page, themedBannedId(theme));
      await page.goto("/banned", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      // Carte 090 : la carte de la page est repérée par son rôle et son titre (plus par la classe .banned-card)
      await expect(page.getByRole("region", { name: "Compte banni" })).toHaveScreenshot(`banni-telephone-${theme}.png`, { animations: "disabled", maxDiffPixelRatio: 0.001 });
    });
  }
});

test("le signalement sans raison affiche une erreur sous les raisons", async ({ page }) => {
  await loginAs(page, E2E.modoId);
  await page.goto(`/forum/topic/${E2E.topicId}`, { waitUntil: "networkidle" });
  await page.locator(REPORT_BUTTON).filter({ visible: true }).first().click();
  await page.getByRole("button", { name: "Envoyer le signalement" }).click();
  await expect(page.getByText("Choisis une raison.")).toBeVisible();
});

test("la modale de signalement est un dialog accessible, fermé par Échap", async ({ page }) => {
  await loginAs(page, E2E.modoId);
  await page.goto(`/forum/topic/${E2E.topicId}`, { waitUntil: "networkidle" });
  await page.locator(REPORT_BUTTON).filter({ visible: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "Signaler un contenu" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
