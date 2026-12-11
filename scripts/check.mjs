/**
 * Vérification rapide du code (niveau 1 des tests) : `pnpm check` à la racine du dépôt.
 * Pas de serveur ni de navigateur : on vérifie seulement que le code est correct, en une minute environ.
 * - Vérification des types TypeScript (`tsc --noEmit`) dans chaque application et chaque paquet, en même temps ;
 * - les tests unitaires du site et du wiki (`pnpm test:unit` dans apps/site et apps/wiki : fonctions isolées comme le moteur BBCode, sans navigateur) ;
 * - puis le cliquet ESLint (apps/site/scripts/lint-ratchet.mjs : le nombre d'erreurs ne doit pas dépasser son plafond).
 * À lancer pendant le développement, à chaque étape. Les tests du site dans un navigateur se lancent à part :
 * `pnpm test:parcours` en fin de carte (niveau 2), `pnpm test:e2e` seulement à la demande (niveau 3).
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPED = ["apps/site", "apps/hub", "apps/bbscheme", "packages/ui", "packages/bbscheme-player", "packages/bbcode", "packages/hub-client", "packages/app-shell", "packages/search", "packages/image-upload", "packages/wiki-preview", "apps/wiki"];

/** Lance une commande dans un dossier ; renvoie son code de sortie, sa sortie et sa durée. */
function run(label, command, cwd) {
  const start = Date.now();
  return new Promise((resolve) => {
    // shell: true pour trouver npx et node sous Windows comme sous Linux
    const child = spawn(command, { cwd: path.join(ROOT, cwd), shell: true });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    child.on("close", (code) => resolve({ label, code, output, seconds: ((Date.now() - start) / 1000).toFixed(0) }));
  });
}

function report({ label, code, output, seconds }) {
  console.log(`${code === 0 ? "OK    " : "ÉCHEC "} ${label} (${seconds} s)`);
  if (code !== 0) console.log(output.trim().split("\n").map((line) => `       ${line}`).join("\n"));
}

const start = Date.now();
// 3 vérifications de types à la fois au plus : chacune peut prendre près de 1 Go de mémoire, et toutes ensemble
// (10 dossiers) ont saturé la mémoire du poste le 10/12/2026
const TYPE_CONCURRENCY = 3;
const types = [];
for (let i = 0; i < TYPED.length; i += TYPE_CONCURRENCY) {
  types.push(...(await Promise.all(TYPED.slice(i, i + TYPE_CONCURRENCY).map((dir) => run(`types ${dir}`, "npx tsc --noEmit", dir)))));
}
types.forEach(report);
const LOADER = "--experimental-strip-types --no-warnings --import ../../scripts/test-loader/alias-loader.mjs --test tests/unit/*.test.mjs";
const units = await Promise.all(["apps/site", "apps/wiki"].map((dir) => run(`tests unitaires ${dir}`, `node ${LOADER}`, dir)));
units.forEach(report);
const lint = await run("ESLint (cliquet)", "node scripts/lint-ratchet.mjs", "apps/site");
report(lint);

const failed = [...types, ...units, lint].filter((result) => result.code !== 0);
console.log(`\n${failed.length === 0 ? "Tout est correct" : `${failed.length} vérification(s) en échec`} — ${((Date.now() - start) / 1000).toFixed(0)} s au total.`);
process.exit(failed.length === 0 ? 0 : 1);
