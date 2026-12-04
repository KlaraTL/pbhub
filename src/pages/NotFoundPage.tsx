import { Link, useNavigate } from "react-router-dom";

const NotFoundPage = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate("/");
        }
    };

    return (
        <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center bg-[#0F1830] px-4 py-12 text-white">
            <div className="w-full max-w-lg rounded-[28px] border border-[#2A3655] bg-[#172241] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.35)] sm:p-10">
                <p className="inline-block rounded-full bg-[#8AB0E3]/15 px-4 py-1 text-sm font-extrabold tracking-wider text-[#8AB0E3]">
                    404
                </p>

                <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Bollen hamnade utanför banan
                </h1>

                <p className="mt-3 text-base text-[#A3AEC4]">
                    Sidan du letar efter finns inte eller har flyttats. Gå tillbaka till startsidan eller kika på kommande spel.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                    <Link
                        to="/"
                        className="inline-flex h-12 items-center justify-center rounded-2xl bg-ball px-6 text-base font-extrabold text-navy transition hover:brightness-105"
                    >
                        Till startsidan
                    </Link>

                    <Link
                        to="/utforska"
                        className="inline-flex h-12 items-center justify-center rounded-2xl border border-[#2A3655] bg-[#1E2A47] px-6 text-base font-bold text-white transition hover:border-[#8AB0E3]"
                    >
                        Utforska spel
                    </Link>
                </div>

                <button
                    type="button"
                    onClick={handleBack}
                    className="mt-6 text-sm font-bold text-[#A3AEC4] underline-offset-4 hover:text-white hover:underline"
                >
                    ← Gå tillbaka till föregående sida
                </button>
            </div>
        </div>
    );
};

export default NotFoundPage;