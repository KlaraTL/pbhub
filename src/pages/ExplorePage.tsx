import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import LevelBadge from "../components/auth/LevelBadge";
import CoachCard from "../components/CoachCard";
import GameCard from "../components/GameCard";
import VenueCard from "../components/VenueCard";
import type { Profile } from "../context/AuthContext";
import useAuth from "../hooks/useAuth";
import { supabase } from "../lib/supabaseClient";
import { startConversation } from "../service/chatService";
import { getCoachesInCity } from "../service/coachService";
import { getAllPlayers, getGames, getPlayersInCity } from "../service/gameService";
import { getVenuesInCity, searchVenues } from "../service/venueService";
import type { Coach } from "../types/coach.types";
import type { Game } from "../types/game.types";
import type { Venue } from "../types/venue.types";

type Tab = "venues" | "games" | "players" | "coaches";

const ALL_CITIES = "";
const PAGE_SIZE = 10;

// Flikarna, med färgen på pricken
const TABS: { value: Tab; label: string; dot: string }[] = [
    { value: "venues", label: "Banor", dot: "#8AB0E3" },
    { value: "games", label: "Spel", dot: "#7FB0E8" },
    { value: "players", label: "Spelare", dot: "#A3AEC4" },
    { value: "coaches", label: "Coacher", dot: "#D9F24B" },
];

const LEVEL_ORDER: Record<string, number> = { nyb: 1, med: 2, avc: 3 };

const isValidTab = (value: string | null): value is Tab => value === "venues" || value === "games" || value === "players" || value === "coaches";

const fullName = (p: Profile) => `${p.username ?? ""} ${p.last_name ?? ""}`.trim();

const initials = (name: string) =>
    name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

const PlayerAvatar = ({ name, src }: { name: string; src?: string | null }) => {
    const [failed, setFailed] = useState(false);
    const cleanSrc = !failed && src?.trim() ? src.trim() : null;

    if (cleanSrc) {
        return (
            <img src={cleanSrc} alt={name || "Spelare"} onError={() => setFailed(true)} className="h-14 w-14 shrink-0 rounded-full object-cover" />
        );
    }

    return (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#2A3655] text-lg font-extrabold text-[#8AB0E3]">
            {initials(name) || "?"}
        </span>
    );
};

const ExplorePage = () => {
    const { currentUser, profile } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = useLocation();

    // Flik, ort och sökord läses direkt från URL:en ("Alla orter" = tom sträng som default)
    const rawTab = searchParams.get("tab");
    const tab: Tab = isValidTab(rawTab) ? rawTab : "venues";
    const city = searchParams.get("city")?.trim() || ALL_CITIES;
    const isAllCities = city === ALL_CITIES;
    const urlQuery = searchParams.get("q") ?? "";

    const [cities, setCities] = useState<string[]>([]);
    const [draftQuery, setDraftQuery] = useState<string | null>(null);
    const [manualTabForQuery, setManualTabForQuery] = useState<string | null>(null);
    const search = draftQuery ?? urlQuery;
    const trimmedSearch = search.trim();
    const q = trimmedSearch.toLowerCase();
    const isSearching = q.length > 0;

    // Vi kopplar extra visade rader till aktuell ort, flik och sökord så det automatiskt nollställs vid ändring
    const filterKey = `${city}|${tab}|${q}`;
    const [extraCountsState, setExtraCountsState] = useState<{ key: string; counts: Record<Tab, number> }>({
        key: filterKey,
        counts: { venues: 0, games: 0, players: 0, coaches: 0 },
    });

    const extraCounts: Record<Tab, number> =
        extraCountsState.key === filterKey ? extraCountsState.counts : { venues: 0, games: 0, players: 0, coaches: 0 };

    const visibleCounts: Record<Tab, number> = {
        venues: PAGE_SIZE + extraCounts.venues,
        games: PAGE_SIZE + extraCounts.games,
        players: PAGE_SIZE + extraCounts.players,
        coaches: PAGE_SIZE + extraCounts.coaches,
    };

    // Se till att aktiv ort (om vald) finns med i dropdownen utan dubbletter
    const cityOptions = Array.from(new Set([...cities, ...(city ? [city] : [])].map((c) => c.trim()).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, "sv"),
    );

    // Hämta orter i bokstavsordning
    useEffect(() => {
        let cancelled = false;
        supabase
            .from("cities")
            .select("name")
            .order("name")
            .then(({ data }) => {
                if (!cancelled && data) {
                    const cleaned = Array.from(new Set(data.map((c) => c.name.trim()).filter(Boolean)));
                    setCities(cleaned);
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const updateParams = (nextTab: Tab, nextQuery: string, nextCity: string = city) => {
        const params = new URLSearchParams(searchParams);
        if (nextTab === "venues") {
            params.delete("tab");
        } else {
            params.set("tab", nextTab);
        }

        const cleanCity = nextCity.trim();
        if (cleanCity) {
            params.set("city", cleanCity);
        } else {
            params.delete("city");
        }

        const trimmed = nextQuery.trim();
        if (trimmed) {
            params.set("q", trimmed);
        } else {
            params.delete("q");
        }

        setSearchParams(params, { replace: true });
    };

    const handleCityChange = (nextCity: string) => {
        updateParams(tab, search, nextCity);
    };

    const handleWrite = async (otherUserId: string) => {
        const conversationId = await startConversation(otherUserId);
        if (conversationId) {
            navigate(`/chat/${conversationId}`);
        }
    };

    // Data per flik. Vi sparar vilken ort den hämtades för ("" = alla orter).
    const [venueResult, setVenueResult] = useState<{ city: string; data: Venue[] } | null>(null);
    const [gameResult, setGameResult] = useState<{ city: string; data: Game[] } | null>(null);
    const [playerResult, setPlayerResult] = useState<{ city: string; data: Profile[] } | null>(null);
    const [coachResult, setCoachResult] = useState<{ city: string; data: Coach[] } | null>(null);

    // Data för global sökning av banor, spel och spelare
    const [allVenues, setAllVenues] = useState<Venue[] | null>(null);
    const [allGames, setAllGames] = useState<Game[] | null>(null);
    const [allPlayers, setAllPlayers] = useState<Profile[] | null>(null);

    // Hämta platser, spel, spelare och coacher för vald ort eller alla orter
    useEffect(() => {
        let cancelled = false;

        getVenuesInCity(city).then((data) => {
            if (!cancelled) setVenueResult({ city, data: (Array.isArray(data) ? data : []) as Venue[] });
        });

        getGames(city).then((data) => {
            if (!cancelled) setGameResult({ city, data: (Array.isArray(data) ? data : []) as Game[] });
        });

        getCoachesInCity(city).then((data) => {
            if (!cancelled) setCoachResult({ city, data: (Array.isArray(data) ? data : []) as Coach[] });
        });

        if (currentUser) {
            const playersPromise = isAllCities ? getAllPlayers() : getPlayersInCity(city);
            playersPromise.then((data) => {
                if (!cancelled) setPlayerResult({ city, data: (Array.isArray(data) ? data : []) as Profile[] });
            });
        }

        return () => {
            cancelled = true;
        };
    }, [city, isAllCities, currentUser]);

    // Global sökning på banor, spel och spelare när man skriver ett sökord
    useEffect(() => {
        if (!isSearching) return;
        let cancelled = false;

        searchVenues(trimmedSearch).then((data) => {
            if (!cancelled) setAllVenues(Array.isArray(data) ? data : []);
        });

        if (allGames === null) {
            getGames("").then((data) => {
                if (!cancelled) setAllGames((Array.isArray(data) ? data : []) as Game[]);
            });
        }

        if (currentUser && allPlayers === null) {
            getAllPlayers().then((data) => {
                if (!cancelled) setAllPlayers(Array.isArray(data) ? data : []);
            });
        }

        return () => {
            cancelled = true;
        };
    }, [isSearching, trimmedSearch, allGames, allPlayers, currentUser]);

    // Sökningen gäller den flik man står på
    const match = (...texts: (string | null | undefined)[]) => !q || texts.some((t) => (t ?? "").toLowerCase().includes(q));

    const sourceVenues = isSearching && allVenues !== null ? allVenues : (venueResult?.data ?? []);
    const venues = sourceVenues.filter((v) => match(v.name, v.area, v.city, v.address));

    const sourceGames = isSearching && allGames !== null ? allGames : (gameResult?.data ?? []);
    const games = sourceGames.filter((g) => match(g.venues?.name, g.venues?.area, g.venues?.city));

    const coaches = (coachResult?.data ?? []).filter((c) => {
        const venueTexts = c.coach_venues.flatMap((cv) => [
            cv.venues?.name,
            cv.venues?.city,
            (cv.venues as { area?: string | null } | null | undefined)?.area,
        ]);
        return match(c.name, ...venueTexts);
    });

    // Spelare visas i vald ort (eller alla orter om ingen ort är vald), och globalt vid sökning
    const sourcePlayers = isSearching && allPlayers !== null ? allPlayers : (playerResult?.data ?? []);
    const players = sourcePlayers
        .filter((p) => p.id !== currentUser?.id && match(p.username, p.last_name, p.city))
        .sort((a, b) =>
            profile
                ? Math.abs((LEVEL_ORDER[a.level] ?? 0) - (LEVEL_ORDER[profile.level] ?? 0)) -
                  Math.abs((LEVEL_ORDER[b.level] ?? 0) - (LEVEL_ORDER[profile.level] ?? 0))
                : 0,
        );

    const isSearchDataReady = allVenues !== null && allGames !== null && coachResult?.city === city && (!currentUser || allPlayers !== null);

    const counts: Record<Tab, number> = {
        venues: venues.length,
        games: games.length,
        players: players.length,
        coaches: coaches.length,
    };

    // Om nuvarande flik har 0 träffar vid sökning men en annan flik har träffar, visa den fliken direkt
    const activeTab: Tab =
        isSearching && isSearchDataReady && manualTabForQuery !== q && counts[tab] === 0
            ? ((["players", "games", "coaches", "venues"] as Tab[]).find((t) => counts[t] > 0) ?? tab)
            : tab;

    const showMore = (targetTab: Tab) => {
        setExtraCountsState((prev) => {
            const current = prev.key === filterKey ? prev.counts : { venues: 0, games: 0, players: 0, coaches: 0 };
            return {
                key: filterKey,
                counts: {
                    ...current,
                    [targetTab]: current[targetTab] + PAGE_SIZE,
                },
            };
        });
    };

    const renderShowMoreButton = (targetTab: Tab, totalCount: number) => {
        const remaining = totalCount - visibleCounts[targetTab];
        if (remaining <= 0) return null;

        return (
            <button
                type="button"
                onClick={() => showMore(targetTab)}
                className="mt-4 h-12 rounded-xl border border-[#2A3655] bg-[#172241] px-6 font-bold text-white transition hover:border-[#8AB0E3]"
            >
                Visa fler ({remaining} kvar)
            </button>
        );
    };

    const visibleVenues = venues.slice(0, visibleCounts.venues);
    const visibleGames = games.slice(0, visibleCounts.games);
    const visiblePlayers = players.slice(0, visibleCounts.players);
    const visibleCoaches = coaches.slice(0, visibleCounts.coaches);

    const handleTabChange = (nextTab: Tab) => {
        setManualTabForQuery(isSearching ? q : null);
        updateParams(nextTab, search);
    };

    const handleSearchChange = (nextQuery: string) => {
        setDraftQuery(nextQuery);
        updateParams(activeTab, nextQuery);
    };

    const handleSearchSubmit = (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setDraftQuery(null);
        setManualTabForQuery(null);
        updateParams(activeTab, search);
    };

    // Laddas fliken just nu?
    const isLoading =
        activeTab === "venues"
            ? isSearching
                ? allVenues === null
                : venueResult?.city !== city
            : activeTab === "games"
              ? isSearching
                  ? allGames === null
                  : gameResult?.city !== city
              : activeTab === "players"
                ? !!currentUser && (isSearching ? allPlayers === null : playerResult?.city !== city)
                : coachResult?.city !== city;

    const headingText = isSearching ? `Sökresultat för "${trimmedSearch}"` : isAllCities ? "Hitta i hela landet" : `Hitta i ${city}`;

    const locationLabel = isSearching ? `sökningen "${trimmedSearch}"` : isAllCities ? "hela landet" : city;

    // Texten med antal, t.ex. "5 banor i hela landet" eller "5 banor i Malmö"
    const countText = {
        venues: `${venues.length} ${venues.length === 1 ? "bana" : "banor"} i ${locationLabel}`,
        games: `${games.length} kommande spel i ${locationLabel}`,
        players: `${players.length} spelare i ${locationLabel}`,
        coaches: `${coaches.length} ${coaches.length === 1 ? "coach" : "coacher"} i ${
            isSearching ? `${isAllCities ? "hela landet" : city} (${trimmedSearch})` : isAllCities ? "hela landet" : city
        }`,
    }[activeTab];

    const createGamePath = city ? `/skapa-spel?city=${encodeURIComponent(city)}` : "/skapa-spel";

    return (
        <div className="relative left-1/2 -mt-6 min-h-[calc(100vh-4rem)] w-screen -translate-x-1/2 overflow-x-clip bg-[#0F1830] px-4 pb-16 pt-10 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">
                {/* Rubrik */}
                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{headingText}</h1>
                <p className="mt-3 text-lg text-[#A3AEC4]">
                    {isSearching
                        ? "Visar träffar i hela landet för din sökning."
                        : "Banor, spel, spelare och coacher i närheten, samlat på ett ställe."}
                </p>

                {/* Ort + Sökbar – samma stil som på startsidan */}
                <form onSubmit={handleSearchSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="flex w-full flex-col items-start gap-1.5 text-left sm:w-auto">
                        <span className="text-xs font-bold uppercase tracking-wider text-white/80">Ort</span>
                        <div className="relative w-full sm:w-44">
                            <select
                                value={city}
                                onChange={(e) => handleCityChange(e.target.value)}
                                className="h-14 w-full cursor-pointer appearance-none rounded-2xl bg-white pl-4 pr-10 text-base font-bold text-navy shadow-sm outline-none ring-1 ring-black/5 focus:ring-4 focus:ring-[#8AB0E3]/40"
                            >
                                <option value={ALL_CITIES}>Alla orter</option>
                                {cityOptions.map((cityName) => (
                                    <option key={cityName} value={cityName}>
                                        {cityName}
                                    </option>
                                ))}
                            </select>
                            <svg
                                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy"
                                viewBox="0 0 20 20"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M6 8l4 4 4-4" />
                            </svg>
                        </div>
                    </label>

                    <div className="flex w-full flex-1 flex-col items-start gap-1.5 text-left">
                        <span className="hidden text-xs font-bold uppercase tracking-wider text-white/80 sm:inline">Sök</span>
                        <div className="flex h-14 w-full items-center rounded-2xl bg-white p-1.5 pl-5 shadow-sm transition focus-within:ring-4 focus-within:ring-[#8AB0E3]/40">
                            <label htmlFor="explore-search" className="sr-only">
                                Sök efter platser, spel eller personer
                            </label>
                            <input
                                id="explore-search"
                                type="search"
                                value={search}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                placeholder="Sök efter platser, spel eller personer …"
                                className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-navy outline-none placeholder:text-slate-400"
                            />
                            <button
                                type="submit"
                                aria-label="Sök"
                                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2762A8] text-white transition hover:bg-[#1E4F8A]"
                            >
                                <svg
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <circle cx="11" cy="11" r="7" />
                                    <path d="M20 20l-4-4" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </form>

                {/* FLIKARNA */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" role="tablist">
                    {TABS.map((t) => {
                        const active = activeTab === t.value;
                        return (
                            <button
                                key={t.value}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => handleTabChange(t.value)}
                                className={
                                    "flex h-12 items-center justify-center gap-2 rounded-2xl border font-bold transition " +
                                    (active ? "border-2 border-[#8AB0E3] bg-[#172241]" : "border-[#2A3655] hover:border-[#A3AEC4]")
                                }
                            >
                                {/* Pricken: fylld när fliken är vald */}
                                <span
                                    className="h-3 w-3 rounded-full border-2"
                                    style={{ borderColor: t.dot, backgroundColor: active ? t.dot : "transparent" }}
                                />
                                {t.label}
                            </button>
                        );
                    })}
                </div>

                {/* Antal */}
                <p className="mt-6 text-[#A3AEC4]">{isLoading ? "Hämtar …" : countText}</p>

                {/* INNEHÅLLET I FLIKEN */}
                <div className="mt-4">
                    {/* BANOR */}
                    {activeTab === "venues" && !isLoading && (
                        <div className="flex flex-col gap-4">
                            {venues.length === 0 && <Empty title="Inga banor hittades" text="Prova ett annat sökord eller byt ort." />}
                            {visibleVenues.map((venue) => (
                                <VenueCard key={venue.id} venue={venue} />
                            ))}
                            <div className="flex justify-center">{renderShowMoreButton("venues", venues.length)}</div>
                        </div>
                    )}

                    {/* SPEL */}
                    {activeTab === "games" && !isLoading && (
                        <>
                            {games.length === 0 ? (
                                <Empty
                                    title="Inga kommande spel"
                                    text="Bli först med att skapa ett spel här."
                                    link={{
                                        to: createGamePath,
                                        label: "Skapa spel",
                                    }}
                                />
                            ) : (
                                <>
                                    <div className="grid gap-5 sm:grid-cols-2">
                                        {visibleGames.map((game) => (
                                            <GameCard key={game.id} game={game} />
                                        ))}
                                    </div>
                                    <div className="flex justify-center">{renderShowMoreButton("games", games.length)}</div>
                                </>
                            )}
                        </>
                    )}

                    {/* SPELARE */}
                    {activeTab === "players" && (
                        <>
                            {!currentUser ? (
                                <Empty
                                    title="Logga in för att se spelare"
                                    text="Av integritetsskäl visas spelare bara för inloggade."
                                    link={{
                                        to: "/logga-in",
                                        label: "Logga in",
                                        state: { from: `${location.pathname}${location.search}` },
                                    }}
                                />
                            ) : isLoading ? null : players.length === 0 ? (
                                <Empty title="Inga andra spelare här än" text="Prova ett annat sökord eller byt ort." />
                            ) : (
                                <>
                                    <ul className="flex flex-col gap-3">
                                        {visiblePlayers.map((p) => {
                                            const displayName = fullName(p);
                                            return (
                                                <li
                                                    key={p.id}
                                                    className="flex items-center gap-4 rounded-2xl border border-[#2A3655] bg-[#172241] p-4"
                                                >
                                                    <PlayerAvatar key={p.avatar_url || p.id} name={displayName} src={p.avatar_url} />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-lg font-bold">{displayName}</p>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                                            <LevelBadge level={p.level} />
                                                            <span className="text-sm text-[#A3AEC4]">{p.city}</span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleWrite(p.id)}
                                                        className="h-11 shrink-0 rounded-xl border border-[#2A3655] px-4 font-bold text-white hover:border-[#A3AEC4]"
                                                    >
                                                        Skriv
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <div className="flex justify-center">{renderShowMoreButton("players", players.length)}</div>
                                </>
                            )}
                        </>
                    )}

                    {/* COACHER */}
                    {activeTab === "coaches" && !isLoading && (
                        <div className="flex flex-col gap-4">
                            {coaches.length === 0 && <Empty title="Inga coacher här än" text="Prova ett annat sökord eller byt ort." />}
                            {visibleCoaches.map((coach) => (
                                <CoachCard key={coach.id} coach={coach} />
                            ))}
                            <div className="flex justify-center">{renderShowMoreButton("coaches", coaches.length)}</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// Tomt läge, som används i alla flikar
const Empty = ({ title, text, link }: { title: string; text: string; link?: { to: string; label: string; state?: unknown } }) => (
    <div className="rounded-2xl border-2 border-dashed border-[#2A3655] p-10 text-center">
        <p className="text-xl font-bold">{title}</p>
        <p className="mt-2 text-[#A3AEC4]">{text}</p>
        {link && (
            <Link to={link.to} state={link.state} className="mt-5 inline-flex h-12 items-center rounded-xl bg-ball px-6 font-bold text-navy">
                {link.label}
            </Link>
        )}
    </div>
);

export default ExplorePage;
