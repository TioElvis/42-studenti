import { Archive, BookOpen, Info, Mail, Settings2, Trophy, UsersRound } from "lucide-react";

/** Sections that don't live on the bottom bar of the compact layout. */
export const MENU_LINKS = [
  { href: "/classifiche", key: "nav.classifiche", Icon: Trophy },
  { href: "/materiale", key: "nav.materiale", Icon: BookOpen },
  { href: "/archivio", key: "nav.archivio", Icon: Archive },
  { href: "/club", key: "nav.club", Icon: UsersRound },
  { href: "/staff", key: "nav.staff", Icon: Mail },
  { href: "/impostazioni", key: "settings.title", Icon: Settings2 },
  { href: "/about", key: "nav.about", Icon: Info },
] as const;
