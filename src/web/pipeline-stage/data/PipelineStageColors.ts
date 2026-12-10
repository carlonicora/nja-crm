export type StageColor = {
  value: string;
  label: string;
  bg: string;
};

export const STAGE_COLORS: StageColor[] = [
  { value: "red-500", label: "Red", bg: "bg-red-500" },
  { value: "orange-500", label: "Orange", bg: "bg-orange-500" },
  { value: "amber-500", label: "Amber", bg: "bg-amber-500" },
  { value: "yellow-500", label: "Yellow", bg: "bg-yellow-500" },
  { value: "lime-500", label: "Lime", bg: "bg-lime-500" },
  { value: "green-500", label: "Green", bg: "bg-green-500" },
  { value: "emerald-500", label: "Emerald", bg: "bg-emerald-500" },
  { value: "teal-500", label: "Teal", bg: "bg-teal-500" },
  { value: "cyan-500", label: "Cyan", bg: "bg-cyan-500" },
  { value: "sky-500", label: "Sky", bg: "bg-sky-500" },
  { value: "blue-500", label: "Blue", bg: "bg-blue-500" },
  { value: "indigo-500", label: "Indigo", bg: "bg-indigo-500" },
  { value: "violet-500", label: "Violet", bg: "bg-violet-500" },
  { value: "purple-500", label: "Purple", bg: "bg-purple-500" },
  { value: "fuchsia-500", label: "Fuchsia", bg: "bg-fuchsia-500" },
  { value: "pink-500", label: "Pink", bg: "bg-pink-500" },
  { value: "rose-500", label: "Rose", bg: "bg-rose-500" },
  { value: "stone-500", label: "Stone", bg: "bg-stone-500" },
  { value: "gray-500", label: "Gray", bg: "bg-gray-500" },
  { value: "slate-500", label: "Slate", bg: "bg-slate-500" },
];

const COLOR_BG_MAP = new Map(STAGE_COLORS.map((c) => [c.value, c.bg]));
const COLOR_LABEL_MAP = new Map(STAGE_COLORS.map((c) => [c.value, c.label]));

// Map legacy hex values to Tailwind color names
const HEX_TO_VALUE: Record<string, string> = {
  "#ef4444": "red-500",
  "#f97316": "orange-500",
  "#f59e0b": "amber-500",
  "#eab308": "yellow-500",
  "#84cc16": "lime-500",
  "#22c55e": "green-500",
  "#14b8a6": "teal-500",
  "#06b6d4": "cyan-500",
  "#0ea5e9": "sky-500",
  "#3b82f6": "blue-500",
  "#6366f1": "indigo-500",
  "#8b5cf6": "violet-500",
  "#a855f7": "purple-500",
  "#d946ef": "fuchsia-500",
  "#ec4899": "pink-500",
  "#f43f5e": "rose-500",
  "#78716c": "stone-500",
  "#6b7280": "gray-500",
  "#64748b": "slate-500",
  "#1e293b": "slate-500",
};

export const DEFAULT_STAGE_COLOR = "gray-500";
export const DEFAULT_STAGE_BG = "bg-gray-500";

function resolveColor(color: string | undefined): string {
  if (!color) return DEFAULT_STAGE_COLOR;
  if (color.startsWith("#")) return HEX_TO_VALUE[color] ?? DEFAULT_STAGE_COLOR;
  return color;
}

export function getStageBgClass(color: string | undefined): string {
  const resolved = resolveColor(color);
  return COLOR_BG_MAP.get(resolved) ?? DEFAULT_STAGE_BG;
}

export function getStageColorLabel(color: string | undefined): string {
  const resolved = resolveColor(color);
  return COLOR_LABEL_MAP.get(resolved) ?? "Gray";
}

export function getStageColorValue(color: string | undefined): string {
  return resolveColor(color);
}
