import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

const Footer = () => {
    const { role } = useAuth();

    return (
        <footer className="border-t border-[#2A3655] bg-[#0F1830] px-4 pb-24 pt-8 text-[#A3AEC4] sm:px-6 md:pb-8 lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
                {/* Vänster: Varumärke */}
                <div className="text-center sm:text-left">
                    <Link to="/" className="text-base font-extrabold tracking-tight text-white">
                        Pickle<span className="text-ball">Connect</span>
                    </Link>
                    <p className="mt-1 text-xs text-[#A3AEC4]/70">Hitta banor, spel, spelare och coacher nära dig.</p>
                </div>

                {/* Mitten: Snabblänkar */}
                <nav aria-label="Sidfotsnavigering" className="flex flex-wrap items-center justify-center gap-6 text-sm">
                    <Link to="/utforska" className="transition hover:text-white">
                        Utforska
                    </Link>
                    <Link to="/skapa-spel" className="transition hover:text-white">
                        Skapa spel
                    </Link>
                    <a
                        href="https://www.pickleballsweden.org/spelregler-pickleball"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition hover:text-white"
                    >
                        Spelregler
                    </a>
                </nav>

                {/* Höger: Diskret adminlänk */}
                <div className="flex items-center gap-4 text-xs">
                    <Link
                        to={role === "admin" ? "/admin" : "/admin/login"}
                        className={
                            role === "admin" ? "font-semibold text-ball transition hover:underline" : "text-[#A3AEC4]/60 transition hover:text-white"
                        }
                    >
                        {role === "admin" ? "Adminpanel" : "Logga in Admin"}
                    </Link>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
