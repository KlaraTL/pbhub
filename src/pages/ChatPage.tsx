import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { ConversationItem, Message } from "../types/chat.types";
import useAuth from "../hooks/useAuth";

import { getConversations, getMessages, markAsRead, sendMessage } from "../service/chatService";
import { supabase } from "../lib/supabaseClient";

const initials = (name?: string | null) => {
    const clean = (name ?? "").trim();
    if (!clean) return "?";
    return clean
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
};

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

const ChatAvatar = ({
    name,
    src,
    sizeClass,
}: {
    name?: string | null;
    src?: string | null;
    sizeClass: string;
}) => {
    const [failed, setFailed] = useState(false);
    const cleanSrc = !failed && src?.trim() ? src.trim() : null;

    if (cleanSrc) {
        return (
            <img
                src={cleanSrc}
                alt={name?.trim() || "Profilbild"}
                onError={() => setFailed(true)}
                className={`${sizeClass} shrink-0 rounded-full object-cover`}
            />
        );
    }

    return (
        <span
            className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-[#2A3655] font-bold text-[#8AB0E3]`}
        >
            {initials(name)}
        </span>
    );
};

const ChatPage = () => {
    const { id: conversationId } = useParams();
    const { currentUser } = useAuth();
    const myId = currentUser?.id ?? "";

    const [conversations, setConversations] = useState<ConversationItem[] | null>(null);
    const [messageResult, setMessageResult] = useState<{ id: string; data: Message[] } | null>(null);
    const [text, setText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const messages = messageResult && messageResult.id === conversationId ? messageResult.data : [];
    const isLoadingMessages = !!conversationId && messageResult?.id !== conversationId;
    const active = conversations?.find((c) => c.id === conversationId);

    // Hämtar listan med konversationer
    const loadConversations = async () => {
        const data = await getConversations(myId);
        setConversations(data);
    };

    // 1. Hämta listan när sidan öppnas, och när man byter konversation
    useEffect(() => {
        if (!myId) return;
        let cancelled = false;
        getConversations(myId).then((data) => {
            if (!cancelled) setConversations(data);
        });
        return () => {
            cancelled = true;
        };
    }, [myId, conversationId]);

    // 2. Hämta meddelandena i den öppna konversationen och markera dem som lästa
    useEffect(() => {
        if (!conversationId || !myId) return;
        let cancelled = false;
        getMessages(conversationId).then((data) => {
            if (cancelled) return;
            setMessageResult({ id: conversationId, data });
            markAsRead(conversationId, myId);
        });
        return () => {
            cancelled = true;
        };
    }, [conversationId, myId]);

    // 3. REALTID: lyssna på nya meddelanden i den öppna konversationen
    useEffect(() => {
        if (!conversationId || !myId) return;

        const channel = supabase
            .channel(`chat-${conversationId}`)
            .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
                (payload) => {
                    const newMessage = payload.new as Message;
                    setMessageResult((prev) => {
                        const list = prev?.id === conversationId ? prev.data : [];
                        if (list.some((m) => m.id === newMessage.id)) return prev;
                        return { id: conversationId, data: [...list, newMessage] };
                    });
                    if (newMessage.sender_id !== myId) markAsRead(conversationId, myId);
                },
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [conversationId, myId]);

    // 4. Scrolla ner till senaste meddelandet
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        const body = text.trim();
        if (!body || !conversationId) return;

        setIsSending(true);
        const { message } = await sendMessage(conversationId, myId, body);
        if (message) {
            setMessageResult((prev) => {
                const list = prev?.id === conversationId ? prev.data : [];
                if (list.some((m) => m.id === message.id)) return prev;
                return { id: conversationId, data: [...list, message] };
            });
            setText("");
            loadConversations();
        }
        setIsSending(false);
    };

    const otherWithAvatar = active?.other as (ConversationItem["other"] & { avatar_url?: string | null }) | undefined;

    return (
        <div className="min-h-dvh bg-[#0F1830] px-4 pb-10 pt-5 text-white sm:px-6 sm:pb-16 sm:pt-10">
            <div className="mx-auto max-w-6xl">
                <div className={conversationId ? "hidden md:block" : "block"}>
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Chatt</h1>
                    <p className="mt-2 text-base text-[#A3AEC4] sm:mt-3 sm:text-lg">Säg hej, bestäm en tid och ses vid nätet.</p>
                </div>

                <div
                    className={
                        "grid overflow-hidden rounded-2xl border border-[#2A3655] bg-[#172241] sm:rounded-3xl md:grid-cols-[320px_1fr] " +
                        (conversationId ? "mt-0 h-[calc(100dvh-7.5rem)] min-h-105 sm:mt-8 sm:h-160" : "mt-5 min-h-65 sm:mt-8 sm:h-160")
                    }
                >
                    {/* LISTAN MED KONVERSATIONER (döljs i mobilen när en chatt är öppen) */}
                    <nav
                        className={"overflow-y-auto border-r border-[#2A3655] " + (conversationId ? "hidden md:block" : "block")}
                        aria-label="Konversationer"
                    >
                        {conversations === null ? (
                            <p className="p-5 text-[#A3AEC4]">Hämtar …</p>
                        ) : conversations.length === 0 ? (
                            <div className="p-6 text-center">
                                <p className="font-bold">Inga meddelanden än</p>
                                <p className="mt-2 text-sm text-[#A3AEC4]">Hitta en spelare under Utforska och tryck på Skriv.</p>
                            </div>
                        ) : (
                            conversations.map((c) => {
                                const otherItem = c.other as ConversationItem["other"] & { avatar_url?: string | null };
                                return (
                                    <Link
                                        key={c.id}
                                        to={`/chat/${c.id}`}
                                        className={
                                            "flex items-center gap-3 border-b border-[#2A3655] p-4 hover:bg-white/5 " +
                                            (c.id === conversationId ? "bg-white/10" : "")
                                        }
                                    >
                                        <ChatAvatar
                                            key={otherItem.avatar_url || otherItem.id}
                                            name={otherItem.username}
                                            src={otherItem.avatar_url}
                                            sizeClass="h-11 w-11"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-bold">{otherItem.username}</span>
                                            <span className="block truncate text-sm text-[#A3AEC4]">
                                                {c.lastMessage
                                                    ? (c.lastMessage.sender_id === myId ? "Du: " : "") + c.lastMessage.body
                                                    : "Ny konversation"}
                                            </span>
                                        </span>
                                        {c.unread > 0 && (
                                            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-2 text-xs font-bold">
                                                {c.unread}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })
                        )}
                    </nav>

                    {/* DEN ÖPPNA KONVERSATIONEN */}
                    {!conversationId ? (
                        <div className="hidden items-center justify-center p-6 text-[#A3AEC4] md:flex">Välj en konversation.</div>
                    ) : (
                        <section className="flex min-h-0 flex-col">
                            {/* Överst: tillbaka i mobilen och namnet */}
                            <header className="flex items-center gap-3 border-b border-[#2A3655] px-3 py-3 sm:p-4">
                                <Link
                                    to="/chatt"
                                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-lg font-bold text-[#A3AEC4] hover:text-white md:hidden"
                                    aria-label="Tillbaka"
                                >
                                    ←
                                </Link>
                                {active && (
                                    <ChatAvatar
                                        key={otherWithAvatar?.avatar_url || otherWithAvatar?.id}
                                        name={otherWithAvatar?.username}
                                        src={otherWithAvatar?.avatar_url}
                                        sizeClass="h-10 w-10"
                                    />
                                )}
                                <span className="truncate font-bold">{otherWithAvatar?.username ?? ""}</span>
                            </header>

                            {/* Meddelandena */}
                            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-5">
                                {isLoadingMessages ? (
                                    <p className="text-center text-[#A3AEC4]">Hämtar meddelanden …</p>
                                ) : messages.length === 0 ? (
                                    <p className="mt-10 text-center text-[#A3AEC4]">Säg hej och bestäm tid och plats.</p>
                                ) : (
                                    messages.map((m: Message) => {
                                        const mine = m.sender_id === myId;
                                        return (
                                            <div key={m.id} className={"flex flex-col " + (mine ? "items-end" : "items-start")}>
                                                <p
                                                    className={
                                                        "max-w-[82%] wrap-break-word rounded-2xl px-3.5 py-2.5 text-sm sm:max-w-[75%] sm:px-4 sm:text-base " +
                                                        (mine ? "rounded-br-md bg-[#8AB0E3] text-navy" : "rounded-bl-md bg-[#2A3655] text-white")
                                                    }
                                                >
                                                    {m.body}
                                                </p>
                                                <span className="mt-1 text-xs text-[#A3AEC4]">{formatTime(m.created_at)}</span>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={bottomRef} />
                            </div>

                            {/* Skriva */}
                            <form onSubmit={handleSend} className="flex gap-2 border-t border-[#2A3655] p-2.5 sm:p-3">
                                <label htmlFor="message" className="sr-only">
                                    Meddelande
                                </label>
                                <input
                                    id="message"
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    maxLength={500}
                                    autoComplete="off"
                                    placeholder="Skriv ett meddelande …"
                                    className="h-11 min-w-0 flex-1 rounded-xl border border-[#2A3655] bg-[#1E2A47] px-3.5 text-base text-white outline-none placeholder:text-[#A3AEC4] focus:border-[#8AB0E3] sm:h-12 sm:px-4"
                                />
                                <button
                                    type="submit"
                                    disabled={isSending || !text.trim()}
                                    className="h-11 shrink-0 rounded-xl bg-ball px-4 font-bold text-navy disabled:opacity-50 sm:h-12 sm:px-5"
                                >
                                    Skicka
                                </button>
                            </form>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatPage;