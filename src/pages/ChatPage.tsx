import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { ConversationItem, Message } from "../types/chat.types";
import useAuth from "../hooks/useAuth";

import { getConversations, getMessages, markAsRead, sendMessage } from "../service/chatService";
import { supabase } from "../lib/supabaseClient";

const URL_REGEX = /(https?:\/\/[^\s]+|\/(?:games|chat|chatt|mina-spel|utforska|profil)\/[^\s]*)/g;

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

const MessageBody = ({ body, mine }: { body: string; mine: boolean }) => {
    const parts = body.split(URL_REGEX);
    const linkClass = "underline font-bold break-all " + (mine ? "text-navy hover:opacity-80" : "text-[#8AB0E3] hover:text-white");

    return (
        <span className="wrap-break-word">
            {parts.map((part, i) => {
                if (!part) return null;

                if (part.startsWith("/")) {
                    return (
                        <Link key={i} to={part} className={linkClass}>
                            {part}
                        </Link>
                    );
                }

                if (part.startsWith("http://") || part.startsWith("https://")) {
                    let href = part;
                    let label = part;
                    try {
                        const parsed = new URL(part);
                        if (parsed.origin === window.location.origin) {
                            return (
                                <Link key={i} to={`${parsed.pathname}${parsed.search}${parsed.hash}`} className={linkClass}>
                                    {parsed.pathname}
                                </Link>
                            );
                        }
                        href = parsed.toString();
                        label = parsed.toString();
                    } catch {
                        // Behåll originaltexten om URL inte kan tolkas
                    }

                    return (
                        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            {label}
                        </a>
                    );
                }

                return <span key={i}>{part}</span>;
            })}
        </span>
    );
};

const ChatAvatar = ({ name, src, sizeClass }: { name?: string | null; src?: string | null; sizeClass: string }) => {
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
        <span className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-[#2A3655] font-bold text-[#8AB0E3]`}>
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
    // Ett utkast per konversation, så texten inte följer med när du byter chatt
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [isSending, setIsSending] = useState(false);
    const messagesContainerRef = useRef<HTMLDivElement>(null);

    const text = conversationId ? (drafts[conversationId] ?? "") : "";
    const setDraft = (id: string, value: string) => setDrafts((prev) => ({ ...prev, [id]: value }));

    const messages = messageResult && messageResult.id === conversationId ? messageResult.data : [];
    const isLoadingMessages = !!conversationId && messageResult?.id !== conversationId;
    const active = conversations?.find((c) => c.id === conversationId);

    const loadConversations = async () => {
        const data = await getConversations(myId);
        setConversations(data);
    };

    // Hämta konversationslistan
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

    // Hämta meddelanden i öppen konversation och markera som lästa
    useEffect(() => {
        if (!conversationId || !myId) return;
        let cancelled = false;
        getMessages(conversationId).then(async (data) => {
            if (cancelled) return;
            setMessageResult({ id: conversationId, data });
            await markAsRead(conversationId, myId);
            if (cancelled) return;
            setConversations((prev) => prev?.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c)) ?? prev);
        });
        return () => {
            cancelled = true;
        };
    }, [conversationId, myId]);

    // Realtid: nya meddelanden i öppen konversation
    useEffect(() => {
        if (!conversationId || !myId) return;

        const channel = supabase
            .channel(`chat-${conversationId}-${crypto.randomUUID()}`)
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
                },
            )
            .subscribe((status, err) => console.log("chat kanal:", status, err ?? ""));

        return () => {
            supabase.removeChannel(channel);
        };
    }, [conversationId, myId]);

    // Realtid: håll konversationslistan och badgar live
    useEffect(() => {
        if (!myId) return;

        const channel = supabase
            .channel(`chat-list-${myId}-${crypto.randomUUID()}`)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, async (payload) => {
                const m = payload.new as Message;
                // Öppen chatt: markera som läst FÖRE omladdning, så badgen inte blinkar till
                if (m.conversation_id === conversationId && m.sender_id !== myId) {
                    await markAsRead(m.conversation_id, myId);
                }
                const data = await getConversations(myId);
                setConversations(data);
            })
            .subscribe((status, err) => console.log("chat-list kanal:", status, err ?? ""));

        return () => {
            supabase.removeChannel(channel);
        };
    }, [myId, conversationId]);

    // Reservlösning: hämta om var 3:e sekund, så det fungerar även om Realtime uteblir
    useEffect(() => {
        if (!myId) return;
        let cancelled = false;

        const id = window.setInterval(async () => {
            const convs = await getConversations(myId);
            if (cancelled) return;
            setConversations(convs);

            if (!conversationId) return;
            const msgs = await getMessages(conversationId);
            if (cancelled) return;

            setMessageResult((prev) => (prev?.id === conversationId && prev.data.length === msgs.length ? prev : { id: conversationId, data: msgs }));
            if (msgs.some((m) => m.sender_id !== myId && !m.read_at)) await markAsRead(conversationId, myId);
        }, 3000);

        return () => {
            cancelled = true;
            window.clearInterval(id);
        };
    }, [myId, conversationId]);

    useEffect(() => {
        const el = messagesContainerRef.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
    }, [messages.length, conversationId]);

    const handleSend = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        const body = text.trim();
        const convId = conversationId;
        if (!body || !convId) return;

        setIsSending(true);
        const { message } = await sendMessage(convId, myId, body);
        if (message) {
            setMessageResult((prev) => {
                const list = prev?.id === convId ? prev.data : [];
                if (list.some((m) => m.id === message.id)) return prev;
                return { id: convId, data: [...list, message] };
            });
            setDraft(convId, "");
            loadConversations();
        }
        setIsSending(false);
    };

    const otherWithAvatar = active?.other as (ConversationItem["other"] & { avatar_url?: string | null }) | undefined;

    return (
        <div className="min-h-dvh bg-[#0F1830] px-4 pb-24 pt-4 text-white sm:px-6 sm:pb-16 sm:pt-10">
            <div className="mx-auto max-w-6xl">
                <div className={conversationId ? "hidden md:block" : "block"}>
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Chatt</h1>
                    <p className="mt-2 text-base text-[#A3AEC4] sm:mt-3 sm:text-lg">Säg hej, bestäm en tid och ses vid nätet.</p>
                </div>

                <div
                    className={
                        "grid overflow-hidden rounded-2xl border border-[#2A3655] bg-[#172241] sm:rounded-3xl md:grid-cols-[320px_1fr] " +
                        (conversationId
                            ? "h-[calc(100dvh-8.5rem)] max-h-[calc(100dvh-8.5rem)] sm:mt-8 sm:h-160 sm:max-h-none md:h-[calc(100dvh-14rem)]"
                            : "mt-5 min-h-65 sm:mt-8 sm:h-160")
                    }
                >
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
                                // Öppen konversation har alltid 0 olästa
                                const unread = c.id === conversationId ? 0 : c.unread;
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
                                        {unread > 0 && (
                                            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-2 text-xs font-bold">
                                                {unread}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })
                        )}
                    </nav>

                    {!conversationId ? (
                        <div className="hidden items-center justify-center p-6 text-[#A3AEC4] md:flex">Välj en konversation.</div>
                    ) : (
                        <section className="flex min-h-0 flex-col">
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

                            <div ref={messagesContainerRef} className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-5">
                                {isLoadingMessages ? (
                                    <p className="text-center text-[#A3AEC4]">Hämtar meddelanden …</p>
                                ) : messages.length === 0 ? (
                                    <p className="mt-10 text-center text-[#A3AEC4]">Säg hej och bestäm tid och plats.</p>
                                ) : (
                                    messages.map((m: Message) => {
                                        const mine = m.sender_id === myId;
                                        return (
                                            <div key={m.id} className={"flex flex-col " + (mine ? "items-end" : "items-start")}>
                                                <div
                                                    className={
                                                        "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm sm:max-w-[75%] sm:px-4 sm:text-base " +
                                                        (mine ? "rounded-br-md bg-[#8AB0E3] text-navy" : "rounded-bl-md bg-[#2A3655] text-white")
                                                    }
                                                >
                                                    <MessageBody body={m.body} mine={mine} />
                                                </div>
                                                <span className="mt-1 text-xs text-[#A3AEC4]">{formatTime(m.created_at)}</span>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <form onSubmit={handleSend} className="flex gap-2 border-t border-[#2A3655] p-2.5 sm:p-3">
                                <label htmlFor="message" className="sr-only">
                                    Meddelande
                                </label>
                                <input
                                    id="message"
                                    value={text}
                                    onChange={(e) => conversationId && setDraft(conversationId, e.target.value)}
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
