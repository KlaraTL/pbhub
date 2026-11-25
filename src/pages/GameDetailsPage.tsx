import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import type { GameDetails, Level } from "../types/game.types";
import { getGame, joinGame, leaveGame } from "../service/gameService";
import LevelBadge from "../components/auth/LevelBadge";
import HeroBackgroundSmall from "./partials/HeroBackgroundSmall";

const LEVEL_LABELS: Record<Level, string> = {
    nyb: "Nybörjare",
    med: "Medel",
    avc: "Avancerad",
    alla: "Alla nivåer",
};

// "Tisdag 24 november"
const formatDate = (iso: string) => {
    const text = new Date(iso).toLocaleDateString("sv-SE", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });
    return text.charAt(0).toUpperCase() + text.slice(1);
};

// "18.00"
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

// "OH" av "Omar Haddad"
const initials = (name: string) =>
    name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

// Gula ikoner till datum, tid och plats
const IconCalendar = () => (
    <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#D9F24B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
);

const IconClock = () => (
    <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#D9F24B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
    </svg>
);

const IconPin = () => (
    <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#D9F24B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
    </svg>
);

const GamePage = () => {
    const { id } = useParams();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    // Vi sparar vilket id spelet hämtades för, så att vi vet när det laddas
    const [result, setResult] = useState<{ id: string; game: GameDetails | null } | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    const isLoading = result?.id !== id;
    const game = result?.game ?? null;

    const refreshGame = async (gameId: string) => {
        const data = await getGame(gameId);
        setResult({ id: gameId, game: data });
    };

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        getGame(id).then((data) => {
            if (!cancelled) setResult({ id, game: data });
        });
        return () => {
            cancelled = true;
        };
    }, [id]);

    if (isLoading) {
        return <p className="py-20 text-center font-semibold text-white">Hämtar spelet …</p>;
    }

    if (!game) {
        return (
            <div className="py-20 text-center text-white">
                <p className="text-xl font-bold">Spelet finns inte längre</p>
                <Link to="/" className="mt-4 inline-block font-bold text-[#8AB0E3] underline">
                    Tillbaka till spelen
                </Link>
            </div>
        );
    }

    const players = game.game_participants;
    const taken = players.length;
    const free = Math.max(0, game.max_players - taken);
    const minutes = Math.round((new Date(game.ends_at).getTime() - new Date(game.starts_at).getTime()) / 60000);
    const organizer = game.organizer_name || game.profiles?.first_name || "Okänd";

    const isJoined = !!currentUser && players.some((p) => p.user_id === currentUser.id);
    const isOrganizer = !!currentUser && game.organizer_id === currentUser.id;
    const isFull = taken >= game.max_players;

    const handleToggleJoin = async () => {
        setActionError(null);

        if (!currentUser) {
            navigate("/login");
            return;
        }

        if (!id) return;

        setIsUpdating(true);
        try {
            if (isJoined) {
                await leaveGame(id, currentUser.id);
            } else {
                await joinGame(id, currentUser.id);
            }
            await refreshGame(id);
        } catch (err: unknown) {
            console.error("Fel vid uppdatering av speldeltagande:", err);
            const message =
                err && typeof err === "object" && "message" in err
                    ? String((err as { message: unknown }).message)
                    : "Kunde inte uppdatera din plats i spelet.";
            setActionError(message);
        } finally {
            setIsUpdating(false);
        }
    };

    const buttonDisabled = isUpdating || (!isJoined && isFull) || (isJoined && isOrganizer);

    return (
        // Mörk bakgrund på hela sidan
        <div className="min-h-screen w-full bg-[#0F1830] pb-16 text-white">
            {/* HEADER med banan till höger */}
            <section className="relative overflow-hidden">
                <HeroBackgroundSmall />

                <div className="relative z-10 mx-auto max-w-6xl min-w-0 px-6 py-10 sm:px-8 sm:py-14">
                    <Link to="/" className="mb-8 inline-flex items-center gap-2 font-bold text-white/85 hover:text-white">
                        ← Alla spel
                    </Link>

                    {/* Etiketter */}
                    <div className="mb-5 flex flex-wrap gap-2">
                        <LevelBadge level={game.level} />
                        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">{game.form}</span>
                        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">{game.venues.type}</span>
                    </div>

                    <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Öppet spel, {game.form.toLowerCase()}</h1>

                    {/* Datum, tid, plats och arrangör */}
                    <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4 text-lg font-bold sm:text-xl lg:gap-x-12">
                        <span className="flex items-center gap-3">
                            <IconCalendar />
                            {formatDate(game.starts_at)}
                        </span>
                        <span className="flex items-center gap-3">
                            <IconClock />
                            {formatTime(game.starts_at)}–{formatTime(game.ends_at)}
                        </span>
                        <span className="flex items-center gap-3">
                            <IconPin />
                            {game.venues.name}, {game.venues.area}
                        </span>
                    </div>
                    <p className="mt-4 text-lg font-bold sm:text-xl">Arrangör: {organizer}</p>

                    <div className="mt-9 flex flex-wrap items-center gap-4">
                        <button
                            type="button"
                            disabled={buttonDisabled}
                            onClick={handleToggleJoin}
                            className={`h-16 rounded-full px-10 text-xl font-extrabold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                isJoined
                                    ? "border-2 border-red-400/60 bg-red-500/20 text-red-200 hover:bg-red-500/30"
                                    : "bg-ball text-navy hover:brightness-105"
                            }`}
                        >
                            {isUpdating ? "Uppdaterar …" : isJoined ? "Lämna spelet" : isFull ? "Spelet är fullt" : "Gå med i spelet"}
                        </button>

                        {isJoined && <span className="text-base font-bold text-ball">Du är anmäld till spelet</span>}
                    </div>

                    {actionError && <p className="mt-4 max-w-xl rounded-xl bg-red-500/20 px-4 py-3 text-sm font-bold text-red-200">{actionError}</p>}
                </div>
            </section>

            {/* INNEHÅLL */}
            <div className="mx-auto grid max-w-6xl min-w-0 gap-10 px-6 pt-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_380px]">
                {/* OM SPELET */}
                <section className="min-w-0">
                    <h2 className="mb-4 text-3xl font-extrabold">Om spelet</h2>
                    <p className="max-w-prose text-xl leading-relaxed text-white/90">
                        {game.about || "Arrangören har inte skrivit något om spelet."}
                    </p>

                    {/* Faktarutor */}
                    <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl bg-[#1E2A47] p-5">
                            <p className="text-[#A3AEC4]">Spelform</p>
                            <p className="mt-1 text-lg font-bold">{game.form}</p>
                        </div>
                        <div className="rounded-2xl bg-[#1E2A47] p-5">
                            <p className="text-[#A3AEC4]">Bankostnad</p>
                            <p className="mt-1 text-lg font-bold">{game.venues.price || "Okänd"}</p>
                        </div>
                        <div className="rounded-2xl bg-[#1E2A47] p-5">
                            <p className="text-[#A3AEC4]">Längd</p>
                            <p className="mt-1 text-lg font-bold">{minutes} minuter</p>
                        </div>
                    </div>
                </section>

                {/* SPELARE */}
                <aside className="h-fit min-w-0 rounded-3xl border border-[#2A3655] bg-[#172241] p-7">
                    <div className="flex items-baseline justify-between">
                        <h2 className="text-2xl font-extrabold">Spelare</h2>
                        <span className="text-xl font-bold text-[#A3AEC4]">
                            {taken} av {game.max_players}
                        </span>
                    </div>

                    {/* Ljusblå stapel som visar hur fullt spelet är */}
                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#2A3655]">
                        <div className="h-full rounded-full bg-[#8AB0E3]" style={{ width: `${Math.min(100, (taken / game.max_players) * 100)}%` }} />
                    </div>

                    {currentUser ? (
                        <ul className="mt-6 flex flex-col gap-4">
                            {players.map((p) => {
                                const name = p.profiles?.first_name ?? "Spelare";
                                const participantIsOrganizer = p.user_id === game.organizer_id;
                                const isMe = p.user_id === currentUser.id;
                                return (
                                    <li key={p.user_id} className="flex items-center gap-4">
                                        <span
                                            className={
                                                "flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-extrabold " +
                                                (participantIsOrganizer ? "bg-navy text-ball" : "bg-[#2A3655] text-[#8AB0E3]")
                                            }
                                        >
                                            {initials(name)}
                                        </span>
                                        <span>
                                            <span className="block text-lg font-bold">{isMe ? "Du" : name}</span>
                                            <span className="text-[#A3AEC4]">
                                                {participantIsOrganizer ? "Arrangör" : p.profiles ? LEVEL_LABELS[p.profiles.level] : ""}
                                            </span>
                                        </span>
                                    </li>
                                );
                            })}

                            {/* Lediga platser */}
                            {Array.from({ length: free }).map((_, i) => (
                                <li key={i} className="flex items-center gap-4">
                                    <span className="h-14 w-14 shrink-0 rounded-full border-2 border-dashed border-[#2A3655]" aria-hidden="true" />
                                    <span className="text-lg font-semibold text-[#A3AEC4]">Ledig plats</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-6 text-[#A3AEC4]">
                            <Link to="/login" className="font-bold text-[#8AB0E3] underline">
                                Logga in
                            </Link>{" "}
                            för att se vilka som är med.
                        </p>
                    )}
                </aside>
            </div>
        </div>
    );
};

export default GamePage;
