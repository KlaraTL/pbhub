import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabaseClient";
import { getUnreadCount } from "../../service/chatService";

function linkStyle({ isActive }: { isActive: boolean }) {
    if (isActive) {
        return "px-3 py-2 font-bold underline decoration-[#D9F24B] decoration-[3px] underline-offset-[10px]";
    }
    return "px-3 py-2 font-bold hover:underline hover:decoration-white/40 decoration-[3px] underline-offset-[10px]";
}

const NavAvatar = ({ name, src }: { name?: string | null; src?: string | null }) => {
    const [failed, setFailed] = useState(false);
    const cleanSrc = !failed && src?.trim() ? src.trim() : null;

    if (cleanSrc) {
        return (
            <img
                src={cleanSrc}
                alt={name?.trim() || "Din profil"}
                onError={() => setFailed(true)}
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white/80"
            />
        );
    }

    return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white font-bold text-navy">
            {name?.trim().charAt(0).toUpperCase() || "?"}
        </span>
    );
};

export const Navigation = () => {
    const { currentUser, profile } = useAuth();
    const location = useLocation();
    const [unread, setUnread] = useState(0);

    useEffect(() => {
        if (!currentUser) return;
        let cancelled = false;

        const update = () =>
            getUnreadCount(currentUser.id).then((n) => {
                if (!cancelled) setUnread(n);
            });

        update();

        // Uppdatera när ett nytt meddelande kommer, eller när något markeras som läst
        const channel = supabase.channel("unread").on("postgres_changes", { event: "*", schema: "public", table: "messages" }, update).subscribe();

        return () => {
            cancelled = true;
            supabase.removeChannel(channel);
        };
    }, [currentUser, location.pathname]);

    const visibleUnread = currentUser ? unread : 0;

    return (
        <>
            <header className="sticky top-0 z-40 bg-navy text-white">
                <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
                    {/* LOGGAN */}
                    <Link to="/" className="flex shrink-0 items-center gap-2 font-['Bungee'] text-lg sm:text-xl">
                        <span className="inline-block h-7 w-7 shrink-0 rounded-full border-2 border-white bg-ball" />
                        The PBhub
                    </Link>

                    {/* DESKTOP-LÄNKAR */}
                    <div className="hidden gap-2 md:flex">
                        <NavLink to="/" end className={linkStyle}>
                            Hem
                        </NavLink>
                        <NavLink to="/utforska" className={linkStyle}>
                            Utforska
                        </NavLink>
                        <NavLink to="/mina-spel" className={linkStyle}>
                            Mina spel
                        </NavLink>
                        <NavLink to="/chatt" className={linkStyle}>
                            Chatt
                            {visibleUnread > 0 && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{visibleUnread}</span>}
                        </NavLink>
                    </div>

                    {/* HÖGERDEL */}
                    <div className="flex items-center gap-2.5">
                        {profile ? (
                            <>
                                <Link to="/skapa-spel" className="rounded-md bg-ball px-3.5 py-2 text-sm font-bold text-navy sm:px-4 sm:text-base">
                                    + Skapa spel
                                </Link>

                                <Link
                                    to="/logga-ut"
                                    className="hidden rounded-md border-2 border-ball bg-transparent px-4 py-1.5 font-bold text-ball transition hover:bg-ball hover:text-navy md:block"
                                >
                                    Logga ut
                                </Link>

                                <Link to="/profil" aria-label="Din profil" className="hidden shrink-0 rounded-full md:block">
                                    <NavAvatar key={profile.avatar_url || profile.id} name={profile.username} src={profile.avatar_url} />
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/logga-in"
                                    className="hidden rounded-md border border-white/60 px-4 py-2 font-bold hover:border-white md:block"
                                >
                                    Logga in
                                </Link>
                                <Link to="/skapa-konto" className="rounded-md bg-ball px-3.5 py-2 text-sm font-bold text-navy sm:px-4 sm:text-base">
                                    Gå med gratis
                                </Link>
                            </>
                        )}
                    </div>
                </nav>
            </header>

            {/* FAST BOTTENMENY (mobil) */}
            <nav
                aria-label="Mobilmeny"
                className="fixed inset-x-0 bottom-0 z-50 border-t border-[#2A3655] bg-navy/95 pb-[env(safe-area-inset-bottom)] text-white backdrop-blur-md md:hidden"
            >
                {currentUser ? (
                    <ul className="mx-auto flex h-16 max-w-lg items-center justify-around px-1">
                        <li className="flex-1">
                            <NavLink
                                to="/"
                                end
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                                    />
                                </svg>
                                <span>Hem</span>
                            </NavLink>
                        </li>

                        <li className="flex-1">
                            <NavLink
                                to="/utforska"
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <circle cx="11" cy="11" r="7" />
                                    <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                                </svg>
                                <span>Utforska</span>
                            </NavLink>
                        </li>

                        <li className="flex-1">
                            <NavLink
                                to="/mina-spel"
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <rect x="3" y="4" width="18" height="17" rx="2" />
                                    <path strokeLinecap="round" d="M8 2v4M16 2v4M3 10h18" />
                                </svg>
                                <span>Mina spel</span>
                            </NavLink>
                        </li>

                        <li className="flex-1">
                            <NavLink
                                to="/chatt"
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <span className="relative inline-flex">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                        />
                                    </svg>
                                    {visibleUnread > 0 && (
                                        <span
                                            aria-label={`${visibleUnread} olästa meddelanden`}
                                            className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold leading-none text-white ring-2 ring-navy"
                                        >
                                            {visibleUnread > 9 ? "9+" : visibleUnread}
                                        </span>
                                    )}
                                </span>
                                <span>Chatt</span>
                            </NavLink>
                        </li>

                        <li className="flex-1">
                            <NavLink
                                to="/profil"
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <circle cx="12" cy="8" r="4" />
                                    <path strokeLinecap="round" d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
                                </svg>
                                <span>Profil</span>
                            </NavLink>
                        </li>
                    </ul>
                ) : (
                    <ul className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
                        <li className="flex-1">
                            <NavLink
                                to="/"
                                end
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                                    />
                                </svg>
                                <span>Hem</span>
                            </NavLink>
                        </li>

                        <li className="flex-1">
                            <NavLink
                                to="/utforska"
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <circle cx="11" cy="11" r="7" />
                                    <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                                </svg>
                                <span>Utforska</span>
                            </NavLink>
                        </li>

                        <li className="flex-1">
                            <NavLink
                                to="/logga-in"
                                className={({ isActive }) =>
                                    `flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"
                                    />
                                </svg>
                                <span>Logga in</span>
                            </NavLink>
                        </li>
                    </ul>
                )}
            </nav>
        </>
    );
};

export default Navigation;
