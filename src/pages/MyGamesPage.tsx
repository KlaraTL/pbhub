import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { deleteGame, getMyGames, leaveGame } from "../service/gameService";
import type { MyGame } from "../types/game.types";
import GameCard from "../components/GameCard";

type Tab = "upcoming" | "organizing" | "past";

const MyGamesPage = () => {
    const { currentUser } = useAuth();
    const [tab, setTab] = useState<Tab>("upcoming");
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [now] = useState(() => Date.now());

    // Vi sparar vems spel som hämtades, så att vi vet när de laddas
    const [result, setResult] = useState<{ userId: string; games: MyGame[] } | null>(null);
    const userId = currentUser?.id ?? "";
    const isLoading = result?.userId !== userId;
    const games = result?.games ?? [];

    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        getMyGames(userId).then((data) => {
            if (!cancelled) setResult({ userId, games: data });
        });
        return () => {
            cancelled = true;
        };
    }, [userId]);

    // Hämtar spelen igen efter att man har lämnat eller tagit bort ett
    const reload = async () => {
        const data = await getMyGames(userId);
        setResult({ userId, games: data });
    };

    const handleLeave = async (gameId: string) => {
        setActionError(null);
        try {
            await leaveGame(gameId, userId);
            await reload();
        } catch {
            setActionError("Det gick inte att lämna spelet.");
        }
    };

    const handleDelete = async (gameId: string) => {
        // Första klicket frågar, andra klicket tar bort
        if (confirmDelete !== gameId) {
            setConfirmDelete(gameId);
            return;
        }
        setActionError(null);
        const { error } = await deleteGame(gameId);
        if (error) setActionError("Det gick inte att ta bort spelet.");
        setConfirmDelete(null);
        await reload();
    };

    // Dela upp spelen i flikarna
    const upcoming = games.filter((g) => new Date(g.ends_at).getTime() > now);
    const past = games.filter((g) => new Date(g.ends_at).getTime() <= now).reverse();
    const organizing = upcoming.filter((g) => g.organizer_id === userId);

    const shown = tab === "upcoming" ? upcoming : tab === "organizing" ? organizing : past;

    const tabs: { value: Tab; label: string; count: number }[] = [
        { value: "upcoming", label: "Kommande", count: upcoming.length },
        { value: "organizing", label: "Som jag arrangerar", count: organizing.length },
        { value: "past", label: "Tidigare", count: past.length },
    ];

    return (
        <div className="-mx-4 -mt-6 min-h-screen bg-[#0F1830] px-4 pb-16 pt-10 text-white sm:-mx-6 lg:-mx-8">
            <div className="mx-auto max-w-6xl">
                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Mina spel</h1>
                <p className="mt-3 text-lg text-[#A3AEC4]">Spelen du har gått med i och spelen du arrangerar.</p>

                {/* Flikar */}
                <div className="mt-8 flex flex-wrap gap-3" role="tablist">
                    {tabs.map((t) => (
                        <button
                            key={t.value}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.value}
                            onClick={() => setTab(t.value)}
                            className={
                                "inline-flex h-12 items-center gap-2 rounded-xl border px-6 font-bold transition " +
                                (tab === t.value ? "border-ball bg-ball text-navy" : "border-[#2A3655] text-white hover:border-[#A3AEC4]")
                            }
                        >
                            {t.label}
                            <span className={"rounded-lg px-2 text-sm " + (tab === t.value ? "bg-navy/15" : "bg-white/10")}>{t.count}</span>
                        </button>
                    ))}
                </div>

                {actionError && <p className="mt-6 font-semibold text-red-300">{actionError}</p>}

                {/* Spelen */}
                <div className="mt-8">
                    {isLoading ? (
                        <p className="py-10 text-center font-semibold text-[#A3AEC4]">Hämtar dina spel …</p>
                    ) : shown.length === 0 ? (
                        <div className="rounded-3xl border-2 border-dashed border-[#2A3655] p-10 text-center">
                            <p className="text-xl font-bold">{tab === "past" ? "Inga tidigare spel än" : "Inga kommande spel"}</p>
                            <p className="mt-2 text-[#A3AEC4]">Hitta ett spel att gå med i, eller skapa ett eget.</p>
                            <div className="mt-6 flex flex-wrap justify-center gap-3">
                                <Link to="/" className="inline-flex h-12 items-center rounded-2xl  bg-ball px-6 font-bold text-navy">
                                    Hitta spel
                                </Link>
                                <Link to="/skapa-spel" className="inline-flex h-12 items-center rounded-2xl border border-[#2A3655] px-6 font-bold">
                                    Skapa spel
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {shown.map((game) => {
                                const isOrganizer = game.organizer_id === userId;
                                const isPast = new Date(game.ends_at).getTime() <= now;
                                return (
                                    <div key={game.id} className="flex h-full flex-col gap-2">
                                        <div className="flex flex-1 flex-col *:h-full">
                                            <GameCard game={game} />
                                        </div>

                                        {/* Knappar under kortet, bara för kommande spel */}
                                        {!isPast &&
                                            (isOrganizer ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(game.id)}
                                                    className="mt-auto h-11 rounded-xl border border-red-400/60 font-bold text-red-300 hover:border-red-300"
                                                >
                                                    {confirmDelete === game.id ? "Klicka igen för att ta bort" : "Ta bort spelet"}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => handleLeave(game.id)}
                                                    className="mt-auto h-11 rounded-xl border border-[#2A3655] font-bold text-white hover:border-[#A3AEC4]"
                                                >
                                                    Lämna spelet
                                                </button>
                                            ))}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyGamesPage;
