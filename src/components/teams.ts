import type { Team } from "./useSession";

// Times disponíveis (usados na tela de entrada e no popup de troca de time).
export const TEAMS: { value: Team; labelKey: string; color: string }[] = [
  { value: "organizer", labelKey: "teamOrganizer", color: "bg-purple-500" },
  { value: "dev", labelKey: "teamDev", color: "bg-blue-500" },
  { value: "qa", labelKey: "teamQA", color: "bg-green-500" },
  { value: "ux", labelKey: "teamUX", color: "bg-pink-500" },
];
