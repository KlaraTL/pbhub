import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import type { GameDetails } from "../types/game.types";
import { deleteGame, getGame, joinGame, leaveGame } from "../service/gameService";
import { sendMessageToUsers, startConversation } from "../service/chatService";
import { supabase } from "../lib/supabaseClient";
import LevelBadge from "../components/auth/LevelBadge";
import HeroBackgroundSmall from "./partials/HeroBackgroundSmall";
import EditGameForm from "./EditGameForm";
import { formatDate, formatTime, initials, LEVEL_LABELS } from "../utils/gameFormat";

const MetaIcon = ({ d }: { d: string }) => (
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
        <path d={d} />
    </svg>
);

const GamePage = () => {
    const { id } = useParams();
    const { currentUser, role } = useAuth();
    const navigate = useNavigate();

    const [result, setResult] = useState<{ id: string; game: GameDetails | null } | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [chattingUserId, setChattingUserId] = useState<string | null>(null);
    const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
    const [broadcastText, setBroadcastText] = useState("");
    const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
    const [broadcastNotice, setBroadcastNotice] = useState<string | null>(null);
    const [joinNotice, setJoinNotice] = useState<string | null>(null);
    const [participantNotice, setParticipantNotice] = useState<string | null>(null);
    const [shareNotice, setShareNotice] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    const previousPlayersRef = useRef<GameDetails["game_participants"]>([]);

    const isLoading = result?.id !== id;
    const game = result?.game ?? null;

    useEffect(() => {
        previousPlayersRef.current = game?.game_participants ?? [];
    }, [game?.game_participants]);

    const refreshGame = async (gameId: string) => {
        const updatedGame = await getGame(gameId);
        setResult({ id: gameId, game: updatedGame });
        return updatedGame;
    };

    useEffect(() => {
        if (!joinNotice) return;
        const timer = window.setTimeout(() => setJoinNotice(null), 5000);
        return () => window.clearTimeout(timer);
    }, [joinNotice]);

    useEffect(() => {
        if (!participantNotice) return;
        const timer = window.setTimeout(() => setParticipantNotice(null), 5000);
        return () => window.clearTimeout(timer);
    }, [participantNotice]);

    useEffect(() => {
        if (!shareNotice) return;
        const timer = window.setTimeout(() => setShareNotice(null), 4000);
        return () => window.clearTimeout(timer);
    }, [shareNotice]);

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        getGame(id).then((data) => {
            if (!cancelled) {
                setResult({ id, game: data });
                setIsEditing(false);
                setIsBroadcastOpen(false);
                setBroadcastNotice(null);
                setJoinNotice(null);
                setParticipantNotice(null);
                setShareNotice(null);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [id]);

    useEffect(() => {
        if (!id) return;

        const channel = supabase
            .channel(`game-participants-${id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "game_participants",
                    filter: `game_id=eq.${id}`,
                },
                async (payload) => {
                    const prevPlayers = previousPlayersRef.current;
                    const updatedGame = await refreshGame(id);

                    const row = (payload.new || payload.old) as { user_id?: string } | null;
                    if (!row?.user_id || row.user_id === currentUser?.id) return;

                    const matchedPlayer =
                        updatedGame?.game_participants.find((p) => p.user_id === row.user_id) ?? prevPlayers.find((p) => p.user_id === row.user_id);
                    const playerName = matchedPlayer?.profiles?.username?.trim();

                    if (payload.eventType === "INSERT") {
                        setParticipantNotice(playerName ? `${playerName} gick med i spelet.` : "En ny spelare har gått med i spelet.");
                    } else if (payload.eventType === "DELETE") {
                        setParticipantNotice(playerName ? `${playerName} lämnade spelet.` : "En spelare har avanmält sig från spelet.");
                    }
                },
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [id, currentUser?.id]);

    if (isLoading) return <p className="py-20 text-center font-semibold text-white">Hämtar spelet …</p>;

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
    const organizer = game.organizer_name || game.profiles?.username || "Okänd";

    const isJoined = !!currentUser && players.some((p) => p.user_id === currentUser.id);
    const isOrganizer = !!currentUser && game.organizer_id === currentUser.id;
    const canEdit = isOrganizer || role === "admin";
    const isFull = taken >= game.max_players;
    const canChatWithOrganizer = !!currentUser && !!game.organizer_id && game.organizer_id !== currentUser.id;
    const otherPlayerIds = currentUser ? [...new Set(players.map((p) => p.user_id).filter((uid) => uid && uid !== currentUser.id))] : [];
    const canMessageAll = !!currentUser && otherPlayerIds.length > 0;

    const handleShareGame = async () => {
        const shareUrl = window.location.href;
        const shareTitle = `Öppet spel (${game.form.toLowerCase()}) – ${game.venues.name}`;
        const shareText =
            free > 0
                ? `${shareTitle} (${formatDate(game.starts_at)} kl. ${formatTime(game.starts_at)}) – ${free} ${
                      free === 1 ? "plats" : "platser"
                  } kvar!`
                : `${shareTitle} (${formatDate(game.starts_at)} kl. ${formatTime(game.starts_at)})`;

        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
            try {
                await navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl,
                });
                return;
            } catch (err: unknown) {
                if (err && typeof err === "object" && "name" in err && err.name === "AbortError") {
                    return;
                }
            }
        }

        try {
            await navigator.clipboard.writeText(shareUrl);
            setShareNotice("Länk kopierad till urklipp!");
        } catch {
            setShareNotice("Kunde inte kopiera länken automatiskt.");
        }
    };

    const handleOpenChat = async (otherUserId: string) => {
        if (!currentUser) return navigate("/logga-in");
        if (otherUserId === currentUser.id || chattingUserId) return;

        setActionError(null);
        setChattingUserId(otherUserId);
        try {
            const convId = await startConversation(otherUserId);
            if (!convId) {
                setActionError("Kunde inte öppna chatten.");
                return;
            }
            navigate(`/chat/${convId}`);
        } finally {
            setChattingUserId(null);
        }
    };

    const handleSendToAll = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser || !canMessageAll) return;
        const body = broadcastText.trim();
        if (!body) return;

        setActionError(null);
        setBroadcastNotice(null);
        setIsSendingBroadcast(true);
        try {
            const { firstConversationId, error } = await sendMessageToUsers(currentUser.id, otherPlayerIds, body);
            if (error && !firstConversationId) {
                setActionError("Kunde inte skicka meddelandet.");
                return;
            }
            setBroadcastText("");
            setIsBroadcastOpen(false);
            setBroadcastNotice(`Meddelandet skickades till ${otherPlayerIds.length} ${otherPlayerIds.length === 1 ? "spelare" : "spelare"}.`);
            if (firstConversationId && otherPlayerIds.length === 1) {
                navigate(`/chat/${firstConversationId}`);
            }
        } finally {
            setIsSendingBroadcast(false);
        }
    };

    const handleDeleteGame = async () => {
        if (!canEdit || !id) return;
        if (!window.confirm("Är du säker på att du vill ta bort det här spelet?")) return;

        setActionError(null);
        setIsDeleting(true);
        try {
            const { error } = await deleteGame(id);
            if (error) {
                setActionError(error.message ?? "Kunde inte ta bort spelet.");
                return;
            }
            navigate("/");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleToggleJoin = async () => {
        setActionError(null);
        setJoinNotice(null);
        if (!currentUser) return navigate("/logga-in");
        if (!id) return;

        setIsUpdating(true);
        try {
            if (isJoined) {
                await leaveGame(id, currentUser.id);
                setJoinNotice("Du har avanmält dig från spelet.");
            } else {
                await joinGame(id, currentUser.id);
                setJoinNotice("Du är nu anmäld till spelet.");
            }
            await refreshGame(id);
        } catch (err: unknown) {
            setActionError(err && typeof err === "object" && "message" in err ? String(err.message) : "Kunde inte uppdatera din plats i spelet.");
        } finally {
            setIsUpdating(false);
        }
    };

    const joinDisabled = isUpdating || (!isJoined && isFull) || (isJoined && isOrganizer);

    return (
        <div className="min-h-screen w-full bg-[#0F1830] pb-24 text-white sm:pb-16">
            <section className="relative overflow-hidden">
                <HeroBackgroundSmall />
                <div className="relative z-10 mx-auto max-w-6xl min-w-0 px-6 py-10 sm:px-8 sm:py-14">
                    <Link to="/" className="mb-8 inline-flex items-center gap-2 font-bold text-white/85 hover:text-white">
                        ← Alla spel
                    </Link>

                    <div className="mb-5 flex flex-wrap gap-2">
                        <LevelBadge level={game.level} />
                        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">{game.form}</span>
                        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">{game.venues.type}</span>
                    </div>

                    <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">Öppet spel, {game.form.toLowerCase()}</h1>

                    <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4 text-lg font-bold sm:text-xl lg:gap-x-12">
                        <span className="flex items-center gap-3">
                            <MetaIcon d="M3 5h18v16H3zM3 10h18M8 3v4M16 3v4" />
                            {formatDate(game.starts_at)}
                        </span>
                        <span className="flex items-center gap-3">
                            <MetaIcon d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2" />
                            {formatTime(game.starts_at)}–{formatTime(game.ends_at)}
                        </span>
                        <span className="flex items-center gap-3">
                            <MetaIcon d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
                            {game.venues.name}, {game.venues.area}
                        </span>
                    </div>

                    <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-lg font-bold sm:text-xl">
                        <span>Arrangör: {organizer}</span>
                        {canChatWithOrganizer && (
                            <button
                                type="button"
                                disabled={chattingUserId === game.organizer_id}
                                onClick={() => handleOpenChat(game.organizer_id)}
                                className="rounded-full border border-white/30 bg-white/10 px-3.5 py-1 text-sm font-bold text-[#8AB0E3] transition hover:bg-white/20 hover:text-white disabled:opacity-60"
                            >
                                {chattingUserId === game.organizer_id ? "Öppnar chatt …" : "Skriv till arrangör"}
                            </button>
                        )}
                        {canMessageAll && (
                            <button
                                type="button"
                                onClick={() => {
                                    setBroadcastNotice(null);
                                    setIsBroadcastOpen((v) => !v);
                                }}
                                className="rounded-full border border-white/30 bg-white/10 px-3.5 py-1 text-sm font-bold text-ball transition hover:bg-white/20"
                            >
                                {isBroadcastOpen ? "Stäng utskick" : `Skriv till alla (${otherPlayerIds.length})`}
                            </button>
                        )}
                    </p>

                    {isBroadcastOpen && canMessageAll && (
                        <form onSubmit={handleSendToAll} className="mt-5 max-w-xl rounded-2xl border border-[#2A3655] bg-[#172241] p-4">
                            <label htmlFor="broadcast-message" className="block text-sm font-bold text-white">
                                Skicka ett meddelande till alla andra i spelet ({otherPlayerIds.length})
                            </label>
                            <textarea
                                id="broadcast-message"
                                rows={3}
                                maxLength={500}
                                value={broadcastText}
                                onChange={(e) => setBroadcastText(e.target.value)}
                                placeholder="T.ex. Vi kör bana 3 ikväll, ses om en stund!"
                                className="mt-2.5 w-full rounded-xl border border-[#2A3655] bg-[#1E2A47] px-3.5 py-2.5 text-base text-white outline-none placeholder:text-[#A3AEC4] focus:border-[#8AB0E3]"
                            />
                            <div className="mt-3 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setIsBroadcastOpen(false)}
                                    className="rounded-xl px-3.5 py-2 text-sm font-bold text-[#A3AEC4] hover:text-white"
                                >
                                    Avbryt
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSendingBroadcast || !broadcastText.trim()}
                                    className="rounded-xl bg-ball px-4 py-2 text-sm font-extrabold text-navy disabled:opacity-50"
                                >
                                    {isSendingBroadcast ? "Skickar …" : "Skicka till alla"}
                                </button>
                            </div>
                        </form>
                    )}

                    {broadcastNotice && (
                        <p className="mt-4 max-w-xl rounded-xl bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-200">{broadcastNotice}</p>
                    )}

                    <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                        {!(isJoined && isOrganizer) && (
                            <button
                                type="button"
                                disabled={joinDisabled}
                                onClick={handleToggleJoin}
                                className={`h-14 w-full rounded-2xl px-8 text-base font-extrabold backdrop-blur-sm transition disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:text-lg ${
                                    isJoined
                                        ? "border-2 border-[#8AB0E3]/60 bg-[#1E2A47] text-white hover:border-red-400/70 hover:bg-red-500/15 hover:text-red-200"
                                        : "bg-ball text-navy hover:brightness-105"
                                }`}
                            >
                                {isUpdating ? "Uppdaterar …" : isJoined ? "Avanmäl" : isFull ? "Spelet är fullt" : "Gå med i spelet"}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleShareGame}
                            className={`h-14 w-full rounded-2xl border px-6 text-base font-bold backdrop-blur-sm transition sm:w-auto ${
                                free > 0 && free <= 2
                                    ? "border-ball/60 bg-[#172241]/95 text-ball hover:bg-ball/15"
                                    : "border-white/25 bg-[#172241]/90 text-white/90 hover:border-[#8AB0E3]/60 hover:bg-white/10 hover:text-white"
                            }`}
                        >
                            {free > 0 && free <= 2 ? `Dela (${free} ${free === 1 ? "plats" : "platser"} kvar)` : "Dela spel"}
                        </button>

                        {canEdit && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setIsEditing((v) => !v)}
                                    className="h-14 w-full rounded-2xl border-2 border-white/70 px-8 text-lg font-bold text-white transition hover:bg-white/10 sm:w-auto"
                                >
                                    {isEditing ? "Stäng redigering" : "Redigera spel"}
                                </button>
                                <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={handleDeleteGame}
                                    className="h-14 w-full rounded-2xl px-6 text-lg font-bold text-red-200 underline-offset-4 transition hover:text-red-100 hover:underline disabled:opacity-60 sm:w-auto"
                                >
                                    {isDeleting ? "Tar bort …" : "Ta bort spel"}
                                </button>
                            </>
                        )}
                    </div>

                    {joinNotice && (
                        <div
                            role="status"
                            className="mt-4 inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-[#8AB0E3]/40 bg-[#172241]/95 px-4 py-2.5 text-sm font-bold text-[#8AB0E3] shadow-lg backdrop-blur-sm"
                        >
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#8AB0E3]" />
                            <span>{joinNotice}</span>
                        </div>
                    )}

                    {participantNotice && (
                        <div
                            role="status"
                            className="mt-3 inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-ball/40 bg-[#172241]/95 px-4 py-2.5 text-sm font-bold text-ball shadow-lg backdrop-blur-sm"
                        >
                            <span className="h-2 w-2 shrink-0 rounded-full bg-ball" />
                            <span>{participantNotice}</span>
                        </div>
                    )}

                    {shareNotice && (
                        <div
                            role="status"
                            className="mt-3 inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-[#8AB0E3]/40 bg-[#172241]/95 px-4 py-2.5 text-sm font-bold text-[#8AB0E3] shadow-lg backdrop-blur-sm"
                        >
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#8AB0E3]" />
                            <span>{shareNotice}</span>
                        </div>
                    )}

                    {actionError && <p className="mt-4 max-w-xl rounded-xl bg-red-500/20 px-4 py-3 text-sm font-bold text-red-200">{actionError}</p>}
                </div>
            </section>

            {canEdit && isEditing && (
                <EditGameForm
                    game={game}
                    isAdmin={role === "admin"}
                    onCancel={() => setIsEditing(false)}
                    onSaved={async () => {
                        await refreshGame(game.id);
                        setIsEditing(false);
                    }}
                />
            )}

            <div className="mx-auto grid max-w-6xl min-w-0 gap-10 px-6 pt-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_380px]">
                <section className="min-w-0">
                    <h2 className="mb-4 text-3xl font-extrabold">Om spelet</h2>
                    <p className="max-w-prose text-xl leading-relaxed text-white/90">
                        {game.about || "Arrangören har inte skrivit något om spelet."}
                    </p>

                    <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
                        {[
                            ["Spelform", game.form],
                            ["Bankostnad", game.venues.price || "Okänd"],
                            ["Längd", `${minutes} minuter`],
                        ].map(([label, val]) => (
                            <div key={label} className="rounded-2xl bg-[#1E2A47] p-5">
                                <p className="text-[#A3AEC4]">{label}</p>
                                <p className="mt-1 text-lg font-bold">{val}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <aside className="h-fit min-w-0 rounded-3xl border border-[#2A3655] bg-[#172241] p-7">
                    <div className="flex items-baseline justify-between">
                        <h2 className="text-2xl font-extrabold">Spelare</h2>
                        <span className="text-xl font-bold text-[#A3AEC4]">
                            {taken} av {game.max_players}
                        </span>
                    </div>

                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#2A3655]">
                        <div className="h-full rounded-full bg-[#8AB0E3]" style={{ width: `${Math.min(100, (taken / game.max_players) * 100)}%` }} />
                    </div>

                    {currentUser ? (
                        <ul className="mt-6 flex flex-col gap-4">
                            {players.map((p) => {
                                const name = p.profiles?.username ?? "Spelare";
                                const isOrg = p.user_id === game.organizer_id;
                                const isMe = p.user_id === currentUser.id;
                                return (
                                    <li key={p.user_id} className="flex items-center justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-4">
                                            <span
                                                className={
                                                    "flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-extrabold " +
                                                    (isOrg ? "bg-navy text-ball" : "bg-[#2A3655] text-[#8AB0E3]")
                                                }
                                            >
                                                {initials(name)}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block truncate text-lg font-bold">{isMe ? "Du" : name}</span>
                                                <span className="text-[#A3AEC4]">
                                                    {isOrg ? "Arrangör" : p.profiles ? LEVEL_LABELS[p.profiles.level] : ""}
                                                </span>
                                            </span>
                                        </div>

                                        {!isMe && (
                                            <button
                                                type="button"
                                                disabled={chattingUserId === p.user_id}
                                                onClick={() => handleOpenChat(p.user_id)}
                                                className="shrink-0 rounded-xl border border-[#2A3655] bg-[#1E2A47] px-3.5 py-2 text-sm font-bold text-[#8AB0E3] transition hover:border-[#8AB0E3] hover:text-white disabled:opacity-60"
                                            >
                                                {chattingUserId === p.user_id ? "…" : "Skriv"}
                                            </button>
                                        )}
                                    </li>
                                );
                            })}

                            {Array.from({ length: free }).map((_, i) => (
                                <li key={i} className="flex items-center gap-4">
                                    <span className="h-14 w-14 shrink-0 rounded-full border-2 border-dashed border-[#2A3655]" aria-hidden="true" />
                                    <span className="text-lg font-semibold text-[#A3AEC4]">Ledig plats</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-6 text-[#A3AEC4]">
                            <Link to="/logga-in" className="font-bold text-[#8AB0E3] underline">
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
