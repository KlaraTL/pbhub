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

const normalizeUrl = (url: string | null | undefined) => {
    const trimmed = url?.trim();
    if (!trimmed) return null;
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const VenueCard = ({ venue }: { venue: Venue }) => {
    // open = true när listan med spel är utfälld
    const [open, setOpen] = useState(false);
    const gameCount = venue.games.length;
    const websiteHref = normalizeUrl(venue.website_url);

    return (
        <article
            className={
                "overflow-hidden rounded-2xl border bg-[#172241] transition " +
                (open ? "border-[#8AB0E3]" : "border-[#2A3655] hover:border-[#3B4B75]")
            }
        >
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
                <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
                    {/* Bild */}
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#2A3655] bg-[#121B35] sm:h-24 sm:w-28">
                        <VenueImage src={venue.image_url} name={venue.name} />
                    </div>

                    {/* Information */}
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-lg font-extrabold text-white sm:text-xl">{venue.name}</h2>
                        <p className="mt-0.5 truncate text-sm text-[#A3AEC4]">
                            {venue.address ? `${venue.address}, ` : ""}
                            {venue.area}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-bold sm:text-sm">
                            <span className="rounded-lg bg-white/10 px-2.5 py-1 text-white">{venue.type}</span>
                            {venue.price && <span className="rounded-lg bg-white/10 px-2.5 py-1 text-white">{venue.price}</span>}
                            <span className="rounded-lg bg-white/10 px-2.5 py-1 text-white">
                                {gameCount === 1 ? "1 kommande spel" : `${gameCount} kommande spel`}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Knappar */}
                <div className="flex w-full shrink-0 flex-wrap gap-2.5 sm:w-auto sm:flex-nowrap sm:items-center">
                    {websiteHref && (
                        <a
                            href={websiteHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-[#2A3655] bg-[#131D38] px-4 text-sm font-bold whitespace-nowrap text-white transition hover:border-[#8AB0E3] hover:text-[#8AB0E3] sm:flex-initial"
                        >
                            <span>Hemsida</span>
                            <span aria-hidden="true">↗</span>
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => setOpen(!open)}
                        aria-expanded={open}
                        className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-[#2A3655] bg-[#131D38] px-4 text-sm font-bold whitespace-nowrap text-white transition hover:border-[#8AB0E3] sm:flex-initial"
                    >
                        {open ? "Dölj spel" : "Visa spel"}
                    </button>
                    <Link
                        to={`/skapa-spel?venue=${venue.id}`}
                        className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-ball px-4 text-sm font-bold whitespace-nowrap text-navy transition hover:brightness-95 sm:flex-initial"
                    >
                        Skapa spel här
                    </Link>
                </div>
            </div>

            {/* Utfälld lista med kommande spel */}
            {open && (
                <div className="border-t border-[#2A3655] bg-[#131D38]/60 px-4 py-3 sm:px-5">
                    {gameCount === 0 ? (
                        <p className="py-1 text-sm text-[#A3AEC4]">Inga kommande spel här än.</p>
                    ) : (
                        <ul className="divide-y divide-[#2A3655]">
                            {venue.games.map((g) => {
                                const free = Math.max(0, g.max_players - (g.game_participants[0]?.count ?? 0));
                                return (
                                    <li key={g.id}>
                                        <Link
                                            to={`/games/${g.id}`}
                                            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3 text-white transition hover:text-ball"
                                        >
                                            <span className="min-w-24 font-bold">{formatWhen(g.starts_at)}</span>
                                            <LevelBadge level={g.level} />
                                            <span className="ml-auto text-xs font-semibold text-[#A3AEC4] sm:text-sm">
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