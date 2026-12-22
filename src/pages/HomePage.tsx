import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { supabase } from "../lib/supabaseClient";
import type { Game } from "../types/game.types";

import HeroBackground from "./partials/HeroBackground";
import GameCard from "../components/GameCard";
import { getGames } from "../service/gameService";

const INITIAL_VISIBLE_GAMES = 5;

// Nollställer klockslaget till midnatt för att kunna jämföra datum
const startOfDay = (d: Date) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x.getTime();
};

// Tolkar "YYYY-MM-DD" från <input type="date"> i lokal tid
const parseDateInput = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;
    return startOfDay(new Date(year, month - 1, day));
};

const normalizeCities = (list: string[]) =>
    Array.from(
        new Map(
            list
                .map((c) => c.trim())
                .filter(Boolean)
                .map((name) => [name.toLocaleLowerCase("sv-SE"), name]),
        ).values(),
    );

export const HomePage = () => {
    const { profile } = useAuth();
    const navigate = useNavigate();
    const dateInputRef = useRef<HTMLInputElement>(null);

    const [cities, setCities] = useState<string[]>([]);
    const [selectedCity, setSelectedCity] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    const [games, setGames] = useState<Game[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_GAMES);

    // Tom sträng = visa alla kommande dagar som standard
    const [selectedDate, setSelectedDate] = useState<string>("");
    const [selectedLevel, setSelectedLevel] = useState<string | null>(null);

    // Använd manuellt vald ort, annars profilens ort, annars "Alla Orter"
    const rawCity = (selectedCity ?? profile?.city ?? "Alla orter").trim() || "Alla orter";
    const level = selectedLevel ?? profile?.level ?? "all";

    // Håll "Alla Orter" överst och övriga orter deduplicerade i svensk bokstavsordning
    const mergedCities = normalizeCities([...cities, rawCity]);
    const matchedCity = mergedCities.find((c) => c.toLocaleLowerCase("sv-SE") === rawCity.toLocaleLowerCase("sv-SE")) ?? rawCity;
    const city = matchedCity;

    const otherCities = mergedCities.filter((c) => c.toLocaleLowerCase("sv-SE") !== "alla orter").sort((a, b) => a.localeCompare(b, "sv-SE"));

    const cityOptions = ["Alla orter", ...otherCities];

    // 1. Hämta orter i bokstavsordning
    useEffect(() => {
        let cancelled = false;
        supabase
            .from("cities")
            .select("name")
            .order("name")
            .then(({ data }) => {
                if (!cancelled && data) {
                    setCities(normalizeCities(data.map((c) => c.name)));
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // 2. Hämta kommande spel när vald ort ändras
    useEffect(() => {
        let isMounted = true;

        const loadGames = async () => {
            await Promise.resolve();
            if (!isMounted) return;
            setIsLoading(true);
            setErrorMessage(null);
            setVisibleCount(INITIAL_VISIBLE_GAMES);

            try {
                const data = await getGames(city);
                if (isMounted) setGames(data);
            } catch (err) {
                if (isMounted) {
                    setErrorMessage(err instanceof Error ? err.message : "Kunde inte hämta spel.");
                }
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        loadGames();

        return () => {
            isMounted = false;
        };
    }, [city]);

    // 3. Filtrera spelen på valt datum och nivå
    const pickedDay = selectedDate ? parseDateInput(selectedDate) : null;

    const filteredGames = games.filter((game) => {
        const gameDay = startOfDay(new Date(game.starts_at));

        if (pickedDay !== null && gameDay !== pickedDay) return false;
        if (level !== "all" && game.level !== level && game.level !== "alla") return false;

        return true;
    });

    const visibleGames = filteredGames.slice(0, visibleCount);
    const remainingGames = filteredGames.length - visibleGames.length;

    const openDatePicker = () => {
        const input = dateInputRef.current;
        if (!input) return;
        if (typeof input.showPicker === "function") {
            input.showPicker();
        } else {
            input.focus();
            input.click();
        }
    };

    return (
        <div className="relative left-1/2 -mt-6 min-h-[calc(100vh-4rem)] w-screen -translate-x-1/2 overflow-x-clip bg-[#0F1830] pb-16">
            {/* HERO */}
            <section className="relative overflow-hidden text-white">
                <HeroBackground />

                <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pb-14 pt-10 text-center sm:py-28">
                    {profile && <p className="mb-2 text-sm font-semibold text-white/80 sm:mb-3 sm:text-base">Hej {profile.username}!</p>}

                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-6xl">Hitta pickleball nära dig</h1>
                    <p className="mt-3 max-w-md text-base text-white/85 sm:mt-4 sm:max-w-none sm:text-xl">
                        Spel, banor, spelare och coacher i din stad, samlat på ett ställe.
                    </p>

                    {/* Ort + Sökfält (skickar vidare till /utforska) */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const params = new URLSearchParams();
                            const trimmed = searchQuery.trim();

                            const matchedCityOption = trimmed
                                ? cityOptions.find(
                                      (c) =>
                                          c.toLocaleLowerCase("sv-SE") !== "alla orter" &&
                                          c.toLocaleLowerCase("sv-SE") === trimmed.toLocaleLowerCase("sv-SE"),
                                  )
                                : undefined;

                            if (matchedCityOption) {
                                // Användaren sökte på en ort -> byt orten direkt till den orten
                                params.set("city", matchedCityOption);
                            } else {
                                // Användaren sökte på t.ex. ett namn eller en bana -> behåll vald ort
                                if (trimmed) {
                                    params.set("q", trimmed);
                                }
                                if (city && city.toLocaleLowerCase("sv-SE") !== "alla orter") {
                                    params.set("city", city);
                                }
                            }

                            const queryString = params.toString();
                            navigate(queryString ? `/utforska?${queryString}` : "/utforska");
                        }}
                        className="mt-6 flex w-full max-w-2xl flex-col gap-3 sm:mt-8 sm:flex-row sm:items-end"
                    >
                        <label className="flex w-full flex-col items-start gap-1.5 text-left sm:w-auto">
                            <span className="text-xs font-bold uppercase tracking-wider text-white/80">Ort</span>
                            <div className="relative w-full sm:w-44">
                                <select
                                    value={city}
                                    onChange={(e) => setSelectedCity(e.target.value)}
                                    className="h-12 w-full cursor-pointer appearance-none rounded-xl bg-white pl-4 pr-10 text-base font-bold text-navy shadow-sm outline-none ring-1 ring-black/5 focus:ring-4 focus:ring-[#8AB0E3]/40"
                                >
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
                            <div className="flex h-12 w-full items-center rounded-xl bg-white p-1 pl-4 text-navy shadow-sm ring-1 ring-black/5 focus-within:ring-4 focus-within:ring-[#8AB0E3]/40">
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Sök spel, spelare eller bana …"
                                    aria-label="Sök spel eller bana"
                                    className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-navy placeholder:text-navy/50 outline-none"
                                />
                                <button
                                    type="submit"
                                    aria-label="Sök"
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2B5EA7] text-white transition hover:bg-[#224C88]"
                                >
                                    <svg
                                        className="h-5 w-5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.4"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="M21 21l-4.35-4.35" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </form>
                    <Link to="/skapa-spel" className="mt-5 font-bold text-white underline decoration-ball decoration-2 underline-offset-4 sm:mt-6">
                        eller skapa ett eget spel →
                    </Link>
                </div>
            </section>

            {/* KOMMANDE SPEL */}
            <section className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-2xl font-extrabold text-white sm:text-3xl">Kommande spel i {city}</h2>
                </div>

                {/* FILTER (Datum & Nivå) */}
                {!isLoading && !errorMessage && (
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-wrap items-end gap-4">
                            <div className="flex flex-col gap-1.5 text-sm font-bold text-white/85">
                                <span id="home-calendar-label">Datum</span>
                                <div className="relative flex h-11 min-w-44 items-center justify-between rounded-xl border border-[#2A3655] bg-[#172241] px-3.5 text-sm font-bold text-white transition focus-within:border-[#8AB0E3]">
                                    <button
                                        type="button"
                                        aria-labelledby="home-calendar-label"
                                        onClick={openDatePicker}
                                        className="flex flex-1 items-center justify-between gap-3 text-left outline-none"
                                    >
                                        <span className={selectedDate ? "text-white" : "text-white/90"}>{selectedDate || "Alla dagar"}</span>
                                        <svg
                                            className="h-4 w-4 shrink-0 text-white/80"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                            <line x1="16" y1="2" x2="16" y2="6" />
                                            <line x1="8" y1="2" x2="8" y2="6" />
                                            <line x1="3" y1="10" x2="21" y2="10" />
                                        </svg>
                                    </button>

                                    {selectedDate && (
                                        <button
                                            type="button"
                                            aria-label="Rensa valt datum"
                                            onClick={() => {
                                                setSelectedDate("");
                                                setVisibleCount(INITIAL_VISIBLE_GAMES);
                                            }}
                                            className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-xs text-[#8AB0E3] transition hover:bg-white/10 hover:text-white"
                                        >
                                            ✕
                                        </button>
                                    )}

                                    <input
                                        ref={dateInputRef}
                                        type="date"
                                        tabIndex={-1}
                                        aria-hidden="true"
                                        value={selectedDate}
                                        onChange={(e) => {
                                            setSelectedDate(e.target.value);
                                            setVisibleCount(INITIAL_VISIBLE_GAMES);
                                        }}
                                        className="pointer-events-none absolute bottom-0 left-0 h-0 w-0 opacity-0"
                                    />
                                </div>
                            </div>

                            <label className="flex flex-col gap-1.5 text-sm font-bold text-white/85">
                                Nivå
                                <div className="relative min-w-44">
                                    <select
                                        value={level}
                                        onChange={(e) => {
                                            setSelectedLevel(e.target.value);
                                            setVisibleCount(INITIAL_VISIBLE_GAMES);
                                        }}
                                        className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-[#2A3655] bg-[#172241] pl-3.5 pr-11 text-sm font-bold text-white outline-none focus:border-[#8AB0E3]"
                                    >
                                        <option value="all">Alla nivåer</option>
                                        <option value="nyb">Nybörjare</option>
                                        <option value="med">Medel</option>
                                        <option value="avc">Avancerad</option>
                                    </select>
                                    <svg
                                        className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/75"
                                        viewBox="0 0 20 20"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M6 8l4 4 4-4" />
                                    </svg>
                                </div>
                            </label>
                        </div>

                        <span className="text-sm font-semibold text-white/70">
                            Visar {visibleGames.length} av {filteredGames.length} spel
                        </span>
                    </div>
                )}

                {isLoading && <p className="py-10 text-center font-semibold text-white/80">Hämtar kommande spel …</p>}

                {!isLoading && errorMessage && (
                    <div className="rounded-2xl border border-red-400/30 bg-red-500/15 p-6 text-center text-red-300">
                        <p className="font-bold">{errorMessage}</p>
                    </div>
                )}

                {!isLoading && !errorMessage && filteredGames.length === 0 && (
                    <div className="rounded-2xl border-2 border-dashed border-[#2A3655] bg-[#172241]/40 p-12 text-center">
                        <p className="text-lg font-extrabold text-white">Inga spel matchar just nu</p>
                        <p className="mt-1 text-sm text-white/70">
                            Prova ett annat datum, en annan nivå eller en annan ort, eller skapa ett eget spel.
                        </p>
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                            {selectedDate && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedDate("");
                                        setVisibleCount(INITIAL_VISIBLE_GAMES);
                                    }}
                                    className="rounded-xl border border-[#2A3655] bg-[#172241] px-5 py-3 text-sm font-bold text-[#8AB0E3] transition hover:border-[#8AB0E3] hover:text-white"
                                >
                                    Visa alla dagar
                                </button>
                            )}
                            <Link
                                to="/skapa-spel"
                                className="inline-block rounded-xl bg-[#8AB0E3] px-6 py-3 text-sm font-extrabold text-navy transition hover:brightness-105"
                            >
                                Skapa spel
                            </Link>
                        </div>
                    </div>
                )}

                {!isLoading && !errorMessage && filteredGames.length > 0 && (
                    <>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {visibleGames.map((game) => (
                                <GameCard key={game.id} game={game} />
                            ))}
                        </div>

                        {remainingGames > 0 && (
                            <div className="mt-8 flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => setVisibleCount((prev) => prev + INITIAL_VISIBLE_GAMES)}
                                    className="rounded-xl border border-[#2A3655] bg-[#172241] px-6 py-3 text-sm font-bold text-white transition hover:border-[#8AB0E3] hover:text-[#8AB0E3]"
                                >
                                    Visa mer ({remainingGames} kvar)
                                </button>
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
};