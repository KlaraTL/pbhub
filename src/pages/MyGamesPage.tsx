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
    const [busyGameId, setBusyGameId] = useState<string | null>(null);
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
        if (busyGameId) return;
        setActionError(null);
        setBusyGameId(gameId);
        try {
            await leaveGame(gameId, userId);
            await reload();
        } catch {
            setActionError("Det gick inte att lämna spelet.");
        } finally {
            setBusyGameId(null);
        }
    };

    const handleDelete = async (gameId: string) => {
        if (busyGameId) return;
        // Första klicket frågar, andra klicket tar bort
        if (confirmDelete !== gameId) {
            setConfirmDelete(gameId);
            return;
        }
        setActionError(null);
        setBusyGameId(gameId);
        try {
            const { error } = await deleteGame(gameId);
            if (error) setActionError("Det gick inte att ta bort spelet.");
            setConfirmDelete(null);
            await reload();
        } finally {
            setBusyGameId(null);
        }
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
        <div className="relative left-1/2 -mt-6 min-h-[calc(100vh-4rem)] w-screen -translate-x-1/2 overflow-x-clip bg-[#0F1830] px-4 pb-16 pt-8 text-white sm:px-6 sm:pt-10 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Mina spel</h1>
                <p className="mt-2.5 text-base text-[#A3AEC4] sm:mt-3 sm:text-lg">Spelen du har gått med i och spelen du arrangerar.</p>

                {/* Flikar */}
                <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-8 sm:gap-3" role="tablist">
                    {tabs.map((t) => {
                        const active = tab === t.value;
                        return (
                            <button
                                key={t.value}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setTab(t.value)}
                                className={
                                    "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition sm:h-12 sm:flex-initial sm:px-6 sm:text-base " +
                                    (active ? "border-ball bg-ball text-navy" : "border-[#2A3655] bg-[#172241]/60 text-white hover:border-[#A3AEC4]")
                                }
                            >
                                <span className="truncate">{t.label}</span>
                                <span className={"shrink-0 rounded-lg px-2 py-0.5 text-xs sm:text-sm " + (active ? "bg-navy/15" : "bg-white/10")}>
                                    {t.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {actionError && <p className="mt-6 font-semibold text-red-300">{actionError}</p>}

                {/* Spelen */}
                <div className="mt-6 sm:mt-8">
                    {isLoading ? (
                        <p className="py-10 text-center font-semibold text-[#A3AEC4]">Hämtar dina spel …</p>
                    ) : shown.length === 0 ? (
                        <div className="rounded-2xl border-2 border-dashed border-[#2A3655] bg-[#172241]/40 px-6 py-10 text-center sm:rounded-3xl sm:p-10">
                            <p className="text-xl font-bold">{tab === "past" ? "Inga tidigare spel än" : "Inga kommande spel"}</p>
                            <p className="mt-2 text-sm text-[#A3AEC4] sm:text-base">Hitta ett spel att gå med i, eller skapa ett eget.</p>
                            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                                <Link
                                    to="/"
                                    className="inline-flex h-12 items-center justify-center rounded-xl bg-ball px-6 font-bold text-navy sm:rounded-2xl"
                                >
                                    Hitta spel
                                </Link>
                                <Link
                                    to="/skapa-spel"
                                    className="inline-flex h-12 items-center justify-center rounded-xl border border-[#2A3655] px-6 font-bold sm:rounded-2xl"
                                >
                                    Skapa spel
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {shown.map((game) => {
                                const isOrganizer = game.organizer_id === userId;
                                const isPast = new Date(game.ends_at).getTime() <= now;
                                const isBusy = busyGameId === game.id;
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
                                                    disabled={isBusy}
                                                    onClick={() => handleDelete(game.id)}
                                                    className="mt-auto h-11 rounded-xl border border-red-400/60 font-bold text-red-300 transition hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {isBusy
                                                        ? "Tar bort …"
                                                        : confirmDelete === game.id
                                                          ? "Klicka igen för att ta bort"
                                                          : "Ta bort spelet"}
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleLeave(game.id)}
                                                    className="mt-auto h-11 rounded-xl border border-[#2A3655] font-bold text-white transition hover:border-[#A3AEC4] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {isBusy ? "Lämnar …" : "Lämna spelet"}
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
