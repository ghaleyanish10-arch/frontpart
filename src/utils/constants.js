export function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return String(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return "TBD";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return "TBD";
  return new Date(dateStr).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const TOURNAMENT_FORMATS = [
  { value: "single_elimination", label: "Single Elimination" },
  { value: "double_elimination", label: "Double Elimination" },
  { value: "round_robin", label: "Round Robin" },
  { value: "swiss", label: "Swiss Layout" },
];

export const TOURNAMENT_STATUSES = [
  "draft",
  "registration_open",
  "registration_closed",
  "in_progress",
  "completed",
  "archived",
];

export const USER_ROLES = [
  { value: "public", label: "Public / Spectator" },
  { value: "player", label: "Player" },
  { value: "team_captain", label: "Team Captain" },
  { value: "admin", label: "Administrator" },
];

export const BAN_TYPES = [
  { value: "temporary", label: "Temporary" },
  { value: "seasonal", label: "Seasonal" },
  { value: "permanent", label: "Permanent" },
];

export const DISPUTE_ACTIONS = [
  { value: "force_win_team_a", label: "Force Win Team A", color: "#00e5ff" },
  { value: "force_win_team_b", label: "Force Win Team B", color: "#ff4081" },
  { value: "rematch", label: "Order Rematch", color: "#ffab00" },
  { value: "no_action", label: "No Action", color: "#78909c" },
];
