import { useState } from "react";
import { Link } from "react-router-dom";
import type { Venue } from "../types/venue.types";
import VenueImage from "./VenueImage";
import LevelBadge from "./auth/LevelBadge";

// "Fre 18.00"
const formatWhen = (iso: string) => {
    const d = new Date(iso);
    const day = d.toLocaleDateString("sv-SE", { weekday: "short" }).replace(".", "");
    const time = d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
    return `${day.charAt(0).toUpperCase() + day.slice(1)} ${time}`;
};

const VenueCard = ({ venue }: { venue: Venue }) => {
    // open = true när listan med spel är utfälld
    const [open, setOpen] = useState(false);
    const gameCount = venue.games.length;

    return (
        <article className={"overflow-hidden rounded-2xl border bg-[#172241] " + (open ? "border-[#8AB0E3]" : "border-[#2A3655]")}>
            <div className="flex flex-wrap items-center gap-5 p-4">
                {/* Bild */}
                <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl">
                    <VenueImage src={venue.image_url} name={venue.name} />
                </div>

                {/* Information */}
                <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-extrabold text-white">{venue.name}</h2>
                    <p className="text-[#A3AEC4]">
                        {venue.address ? `${venue.address}, ` : ""}
                        {venue.area}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold">
                        <span className="rounded-xl bg-white/10 px-3 py-1 text-white">{venue.type}</span>
                        {venue.price && <span className="rounded-xl bg-white/10 px-3 py-1 text-white">{venue.price}</span>}
                        <span className="rounded-xl bg-white/10 px-3 py-1 text-white">
                            {gameCount === 1 ? "1 kommande spel" : `${gameCount} kommande spel`}
                        </span>
                    </div>
                </div>

                {/* Knappar */}
                <div className="flex w-full gap-2 sm:w-auto sm:flex-col">
                    <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        aria-expanded={open}
                        className="h-11 flex-1 rounded-xl border border-[#2A3655] px-4 font-bold text-white hover:border-[#A3AEC4]"
                    >
                        {open ? "Dölj spel" : "Visa spel"}
                    </button>
                    <Link
                        to={`/skapa-spel?venue=${venue.id}`}
                        className="flex h-11 flex-1 items-center justify-center rounded-xl bg-ball px-4 font-bold text-navy"
                    >
                        Skapa spel här
                    </Link>
                </div>
            </div>

            {/* Utfälld lista med kommande spel */}
            {open && (
                <div className="border-t border-[#2A3655] px-5 py-4">
                    {gameCount === 0 ? (
                        <p className="text-[#A3AEC4]">Inga kommande spel här än.</p>
                    ) : (
                        <ul className="flex flex-col">
                            {venue.games.map((g) => {
                                const free = Math.max(0, g.max_players - (g.game_participants[0]?.count ?? 0));
                                return (
                                    <li key={g.id} className="border-b border-[#2A3655] last:border-0">
                                        <Link
                                            to={`/games/${g.id}`}
                                            className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-white hover:text-ball"
                                        >
                                            <span className="min-w-28 font-bold">{formatWhen(g.starts_at)}</span>
                                            <LevelBadge level={g.level} />
                                            <span className="ml-auto text-sm font-semibold text-[#A3AEC4]">
                                                {free === 0 ? "Fullt" : `${free}/${g.max_players} platser lediga`}
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}
        </article>
    );
};

export default VenueCard;
