import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabaseClient";
import { getUnreadCount } from "../../service/chatService";
import MobileBottomNav from "../../components/MobileBottomNav";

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
    const { currentUser, profile, isProfileLoading } = useAuth();
    const location = useLocation();
    const [unread, setUnread] = useState(0);
    const userId = currentUser?.id;

    // Hämta om vid sidbyte
    useEffect(() => {
        if (!userId) return;
        let cancelled = false;

        getUnreadCount(userId).then((n) => {
            if (!cancelled) setUnread(n);
        });

        return () => {
            cancelled = true;
        };
    }, [userId, location.pathname]);

    // Prenumerera en gång per användare (inte per sidbyte)
    useEffect(() => {
        if (!userId) return;
        let cancelled = false;

        const update = () => {
            getUnreadCount(userId).then((n) => {
                if (!cancelled) setUnread(n);
            });
        };

        window.addEventListener("unread-changed", update);

        const channel = supabase
            .channel(`unread-${userId}-${crypto.randomUUID()}`)
            .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, update)
            .subscribe((status, err) => console.log("Realtid meny:", status, err ?? ""));

        return () => {
            cancelled = true;
            window.removeEventListener("unread-changed", update);
            supabase.removeChannel(channel);
        };
    }, [userId]);

    const visibleUnread = currentUser ? unread : 0;

    return (
        <>
            <header className="fixed inset-x-0 top-0 z-40 bg-navy pt-[env(safe-area-inset-top)] text-white">
                <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
                    {/* LOGGAN */}
                    <Link to="/" className="flex shrink-0 items-center gap-2 font-['Bungee'] text-lg sm:text-xl">
                        <span className="inline-block h-7 w-7 shrink-0 rounded-full border-2 border-white bg-ball" />
                        PickleConnect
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
                            <span className="inline-flex items-center gap-1.5">
                                <span>Chatt</span>
                                {visibleUnread > 0 && (
                                    <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-extrabold leading-none text-white">
                                        {visibleUnread > 9 ? "9+" : visibleUnread}
                                    </span>
                                )}
                            </span>
                        </NavLink>
                    </div>

                    {/* HÖGERDEL */}
                    <div className="flex items-center gap-2.5">
                        {currentUser ? (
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

                                {profile ? (
                                    <Link to="/profil" aria-label="Din profil" className="hidden shrink-0 rounded-full md:block">
                                        <NavAvatar key={profile.avatar_url || profile.id} name={profile.username} src={profile.avatar_url} />
                                    </Link>
                                ) : isProfileLoading ? (
                                    <span aria-hidden="true" className="hidden h-10 w-10 shrink-0 rounded-full bg-white/15 md:block" />
                                ) : null}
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

            <div aria-hidden="true" className="h-[calc(4rem+env(safe-area-inset-top))]" />

            <MobileBottomNav unreadChatCount={visibleUnread} />
        </>
    );
};

export default Navigation;
