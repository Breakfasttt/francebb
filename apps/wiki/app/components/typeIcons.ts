/** Icône Lucide de chaque rubrique (accès rapides de l'accueil, titres des portails). Les pages n'ont pas d'image. */
import { Bandage, BookOpen, CircleHelp, CloudSun, Coins, Dices, Fingerprint, Flag, Landmark, ScrollText, Shield, Star, Tag, Trophy, User, Zap, type LucideIcon } from "lucide-react";
import type { EntryTypeName } from "@/lib/entryTypes";

export const TYPE_ICONS: Record<EntryTypeName, LucideIcon> = {
  RULE: BookOpen,
  SKILL: Zap,
  TRAIT: Fingerprint,
  TEAM: Shield,
  POSITIONAL: User,
  STAR_PLAYER: Star,
  PRAYER: Dices,
  INDUCEMENT: Coins,
  SPECIAL_RULE: ScrollText,
  WEATHER: CloudSun,
  KICKOFF: Flag,
  CASUALTY: Bandage,
  FAQ: CircleHelp,
  NAF: Trophy,
  LORE: Landmark,
  KEYWORD: Tag,
};
