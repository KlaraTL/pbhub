import LevelBadge from "./auth/LevelBadge";
import type { Coach } from "../types/coach.types";

interface CoachCardProps {
    coach: Coach;
}

export const CoachCard = ({ coach }: CoachCardProps) => {
    const venueNames = coach.coach_venues.map((cv) => cv.venues?.name).filter((name): name is string => Boolean(name));

    const initials = coach.name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2A3655] bg-[#172241] p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#2A3655] text-lg font-extrabold text-ball">
                    {initials}
                </span>

                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-white">{coach.name}</h3>
                        <span className="rounded-lg bg-[#2A3655] px-2.5 py-0.5 text-xs font-bold text-[#8AB0E3]">{coach.kind}</span>
                    </div>

                    {venueNames.length > 0 && <p className="mt-1 text-sm text-[#A3AEC4]">{venueNames.join(" • ")}</p>}

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {coach.levels.map((level) => (
                            <LevelBadge key={level} level={level} />
                        ))}
                        {coach.price && (
                            <span className="rounded-lg border border-[#2A3655] px-2.5 py-0.5 text-xs font-semibold text-white">{coach.price}</span>
                        )}
                    </div>
                </div>
            </div>

            {coach.contact && (
                <a
                    href={coach.contact.includes("@") ? `mailto:${coach.contact}` : `tel:${coach.contact}`}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-ball px-5 font-bold text-[#0F1830] transition hover:brightness-95"
                >
                    Kontakta
                </a>
            )}
        </div>
    );
};

export default CoachCard;
