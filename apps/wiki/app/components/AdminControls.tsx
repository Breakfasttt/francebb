"use client";
/** Contrôles des admins du wiki : rôle d'un membre, masquage de tout le texte de Games Workshop. */
import { useTransition } from "react";
import { Button, Select, toast } from "@bbfrance/ui";
import { setGwContentHidden, setMemberRole } from "@/app/actions";
import type { WikiRoleName } from "@/lib/wikiRoles";

const ROLES: { value: WikiRoleName; label: string }[] = [
  { value: "CONTRIBUTOR", label: "Contributeur" },
  { value: "REVIEWER", label: "Relecteur" },
  { value: "ADMIN", label: "Admin" },
];

export function RoleSelect({ memberId, name, role, disabled }: { memberId: string; name: string; role: WikiRoleName; disabled: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Select
      aria-label={`Rôle de ${name}`}
      defaultValue={role}
      disabled={disabled || pending}
      onChange={(event) => {
        const next = event.target.value as WikiRoleName;
        startTransition(async () => {
          const result = await setMemberRole(memberId, next);
          if (result.success) toast.success(`${name} est maintenant ${ROLES.find((r) => r.value === next)?.label.toLowerCase()}.`);
          else toast.error(result.error, { duration: 7000 });
        });
      }}
    >
      {ROLES.map((r) => (
        <option key={r.value} value={r.value}>{r.label}</option>
      ))}
    </Select>
  );
}

export function GwContentToggle({ hidden }: { hidden: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant="secondary"
      size="tap"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setGwContentHidden(!hidden);
          if (result.success) toast.success(hidden ? "Le texte de Games Workshop est de nouveau affiché." : "Le texte de Games Workshop est masqué partout.");
          else toast.error(result.error, { duration: 7000 });
        })
      }
    >
      {hidden ? "Réafficher le texte de Games Workshop" : "Masquer tout le texte de Games Workshop"}
    </Button>
  );
}
