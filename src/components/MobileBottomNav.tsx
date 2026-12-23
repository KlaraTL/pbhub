import { type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import useAuth from "../hooks/useAuth";

type Props = {
    unreadChatCount?: number;
};

type NavItem = {
    to: string;
    label: string;
    icon: ReactNode;
    badge?: number;
};

const MobileBottomNav = ({ unreadChatCount = 0 }: Props) => {
    const { currentUser } = useAuth();

    const navItems: NavItem[] = currentUser
        ? [
              {
                  to: "/",
                  label: "Hem",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                          />
                      </svg>
                  ),
              },
              {
                  to: "/utforska",
                  label: "Utforska",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <circle cx="11" cy="11" r="7" />
                          <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                      </svg>
                  ),
              },
              {
                  to: "/mina-spel",
                  label: "Mina spel",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <rect x="3" y="4" width="18" height="17" rx="2" />
                          <path strokeLinecap="round" d="M8 2v4M16 2v4M3 10h18" />
                      </svg>
                  ),
              },
              {
                  to: "/chatt",
                  label: "Chatt",
                  badge: unreadChatCount,
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                          />
                      </svg>
                  ),
              },
              {
                  to: "/profil",
                  label: "Profil",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <circle cx="12" cy="8" r="4" />
                          <path strokeLinecap="round" d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
                      </svg>
                  ),
              },
          ]
        : [
              {
                  to: "/",
                  label: "Hem",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"
                          />
                      </svg>
                  ),
              },
              {
                  to: "/utforska",
                  label: "Utforska",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <circle cx="11" cy="11" r="7" />
                          <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                      </svg>
                  ),
              },
              {
                  to: "/logga-in",
                  label: "Logga in",
                  icon: (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />
                      </svg>
                  ),
              },
          ];

    return (
        <div className="fixed inset-x-0 bottom-0 z-50 md:hidden">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-12 top-0 border-t border-[#2A3655] bg-[#131C36]" />
            <nav aria-label="Mobilmeny" className="relative pb-[env(safe-area-inset-bottom)]">
                <ul className="mx-auto flex h-16 max-w-lg items-center justify-around px-1">
                    {navItems.map((item) => (
                        <li key={item.to} className="flex-1">
                            <NavLink
                                to={item.to}
                                end={item.to === "/"}
                                className={({ isActive }) =>
                                    `relative flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-bold transition ${
                                        isActive ? "text-ball" : "text-[#A3AEC4] hover:text-white"
                                    }`
                                }
                            >
                                <span className="relative inline-flex items-center justify-center">
                                    {item.icon}
                                    {typeof item.badge === "number" && item.badge > 0 && (
                                        <span
                                            aria-label={`${item.badge} olästa meddelanden`}
                                            className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold leading-none text-white"
                                        >
                                            {item.badge > 9 ? "9+" : item.badge}
                                        </span>
                                    )}
                                </span>
                                <span className="truncate">{item.label}</span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>
    );
};

export default MobileBottomNav;
