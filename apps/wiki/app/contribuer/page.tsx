/**
 * /contribuer : l'aide pour contribuer est une page du wiki (rubrique « contribuer », carte 232), modifiable et
 * versionnée comme les autres. Cette adresse, citée dans le panneau, y mène.
 */
import { redirect } from "next/navigation";

export default function ContributePage() {
  redirect("/rubriques/contribuer");
}
