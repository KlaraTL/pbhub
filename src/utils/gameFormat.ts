import type { Level } from "../types/game.types";

export const formatDate = (iso: string) => {
    const s = new Date(iso).toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" });
    return s.charAt(0).toUpperCase() + s.slice(1);
};

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

export const toDateVal = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const toTimeVal = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const initials = (name: string) =>
    name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

export const LEVELS: { value: Level; label: string }[] = [
    { value: "nyb", label: "Nybörjare" },
    { value: "med", label: "Medel" },
    { value: "avc", label: "Avancerad" },
    { value: "alla", label: "Alla nivåer" },
];

export const LEVEL_LABELS = Object.fromEntries(LEVELS.map((l) => [l.value, l.label])) as Record<Level, string>;
