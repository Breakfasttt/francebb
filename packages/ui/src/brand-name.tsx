/**
 * Le nom « FRANCE » + « BB » composé en typographie (DESIGN.md : pas d'écusson ni de logo dessiné ; FranceBB, jamais
 * BBFrance), aux couleurs de la barre du haut : son texte éclairci pour « FRANCE », la couleur du logo du thème pour
 * « BB » (`--bb-logo-accent`). Partagé par le site, le hub et le wiki. Caché aux lecteurs d'écran : le lien qui
 * l'entoure porte son nom (aria-label).
 */
export function BrandName() {
  return (
    <span aria-hidden="true">
      <span className="text-bb-nav-text brightness-[1.35]">FRANCE</span>
      <span className="text-bb-logo-accent">BB</span>
    </span>
  );
}
