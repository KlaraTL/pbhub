import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { supabase } from "../lib/supabaseClient";
import type { Game } from "../types/game.types";

import HeroBackground from "./partials/HeroBackground";
import GameCard from "../components/GameCard";
import { getGames } from "../service/gameService";

// Nollställer klockslaget till midnatt för att kunna jämföra datum
const startOfDay = (d: Date) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x.getTime();
};

export const HomePage = () => {
    const { profile } = useAuth();
    const navigate = useNavigate();

    const [cities, setCities] = useState<string[]>([]);
    const [selectedCity, setSelectedCity] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    const [games, setGames] = useState<Game[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [day, setDay] = useState("all");
    const [selectedLevel, setSelectedLevel] = useState<string | null>(null);

    // Använd manuellt vald ort, annars profilens ort, annars "Malmö"
    const city = selectedCity ?? profile?.city ?? "Malmö";
    const level = selectedLevel ?? profile?.level ?? "all";

    // Se till att aktiv ort alltid finns med i dropdownen
    const cityOptions = Array.from(new Set([...cities, city]));

    // 1. Hämta orter i bokstavsordning
    useEffect(() => {
        supabase
            .from("cities")
            .select("name")
            .order("name")
            .then(({ data }) => {
                if (data) setCities(data.map((c) => c.name));
            });
    }, []);

    // 2. Hämta kommande spel när vald ort ändras
    useEffect(() => {
        let isMounted = true;

        const loadGames = async () => {
            await Promise.resolve();
            if (!isMounted) return;
            setIsLoading(true);
            setErrorMessage(null);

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

    // 3. Filtrera spelen på dag och nivå
    const today = startOfDay(new Date());
    const tomorrow = today + 86400000;

    const filteredGames = games.filter((game) => {
        const gameDay = startOfDay(new Date(game.starts_at));
        const weekday = new Date(game.starts_at).getDay();

        if (day === "today" && gameDay !== today) return false;
        if (day === "tomorrow" && gameDay !== tomorrow) return false;
        if (day === "weekend" && weekday !== 0 && weekday !== 6) return false;
        if (level !== "all" && game.level !== level && game.level !== "alla") return false;

        return true;
    });

    return (
        <div className="relative left-1/2 -mt-6 min-h-[calc(100vh-4rem)] w-screen -translate-x-1/2 overflow-x-clip bg-[#0F1830] pb-16">
            {/* HERO */}
            <section className="relative overflow-hidden text-white">
                <HeroBackground />

                <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center sm:py-28">
                    {profile && <p className="mb-3 font-semibold text-white/80">Hej {profile.first_name}!</p>}

                    <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Hitta pickleball nära dig</h1>
                    <p className="mt-4 text-lg text-white/85 sm:text-xl">Spel, banor, spelare och coacher i din stad, samlat på ett ställe.</p>

                    {/* Ort + Sökfält (skickar vidare till /explore) */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const params = new URLSearchParams({ city });
                            if (searchQuery.trim()) params.set("q", searchQuery.trim());
                            navigate(`/utforska?${params.toString()}`);
                        }}
                        className="mt-8 flex w-full max-w-2xl flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                    >
                        <label className="flex items-center justify-between gap-3 font-bold sm:justify-start">
                            <span>Ort</span>
                            <div className="relative flex-1 sm:flex-initial">
                                <select
                                    value={city}
                                    onChange={(e) => setSelectedCity(e.target.value)}
                                    className="h-12 w-full min-w-40 cursor-pointer appearance-none rounded-xl bg-white pl-4 pr-10 font-bold text-navy outline-none sm:w-auto"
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

                        <div className="flex h-12 flex-1 items-center rounded-xl bg-white p-1 pl-4 text-navy shadow-sm">
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Sök spel eller bana ..."
                                aria-label="Sök spel eller bana"
                                className="h-full w-full bg-transparent text-base font-medium text-navy placeholder:text-navy/55 outline-none"
                            />
                            <button
                                type="submit"
                                aria-label="Sök"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2B5EA7] text-white transition hover:brightness-110"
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
                    </form>

                    <Link to="/skapa-spel" className="mt-6 font-bold text-white underline decoration-ball decoration-2 underline-offset-4">
                        eller skapa ett eget spel →
                    </Link>
                </div>
            </section>

            {/* KOMMANDE SPEL */}
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <h2 className="text-3xl font-extrabold text-white">Kommande spel i {city}</h2>

                    {games.length > 0 && (
                        <Link to={`/explore?city=${encodeURIComponent(city)}`} className="font-bold text-[#8AB0E3] hover:underline">
                            Visa alla spel →
                        </Link>
                    )}
                </div>

                {/* FILTER (Dag & Nivå) */}
                {!isLoading && !errorMessage && (
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-wrap gap-4">
                            <label className="flex flex-col gap-1.5 text-sm font-bold text-white/85">
                                Dag
                                <div className="relative min-w-44">
                                    <select
                                        value={day}
                                        onChange={(e) => setDay(e.target.value)}
                                        className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-[#2A3655] bg-[#172241] pl-3.5 pr-11 text-sm font-bold text-white outline-none focus:border-[#8AB0E3]"
                                    >
                                        <option value="all">Alla dagar</option>
                                        <option value="today">Idag</option>
                                        <option value="tomorrow">Imorgon</option>
                                        <option value="weekend">Helg</option>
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
                            <label className="flex flex-col gap-1.5 text-sm font-bold text-white/85">
                                Nivå
                                <div className="relative min-w-44">
                                    <select
                                        value={level}
                                        onChange={(e) => setSelectedLevel(e.target.value)}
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

                        <span className="text-sm font-semibold text-white/70">{filteredGames.length} spel</span>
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
                        <p className="mt-1 text-sm text-white/70">Prova ett annat filter eller en annan ort, eller skapa ett eget spel.</p>
                        <Link
                            to="/skapa-spel"
                            className="mt-5 inline-block rounded-xl bg-[#8AB0E3] px-6 py-3 text-sm font-extrabold text-navy transition hover:brightness-105"
                        >
                            Skapa spel
                        </Link>
                    </div>
                )}

                {!isLoading && !errorMessage && filteredGames.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredGames.map((game) => (
                            <GameCard key={game.id} game={game} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};
