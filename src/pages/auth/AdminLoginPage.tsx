import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabaseClient";

const AdminLoginPage = () => {
    const { currentUser, role, isProfileLoading, login, logout } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isProfileLoading && currentUser && role === "admin") {
            navigate("/admin", { replace: true });
        }
    }, [currentUser, role, isProfileLoading, navigate]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSubmitting(true);

        const { data, error: signInError } = await login(email.trim(), password);

        if (signInError || !data.user) {
            setError("Fel e-postadress eller lösenord.");
            setSubmitting(false);
            return;
        }

        const { data: profileData, error: profileError } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();

        if (profileError || profileData?.role !== "admin") {
            await logout();
            setError("Det här kontot saknar administratörsbehörighet.");
            setSubmitting(false);
            return;
        }

        navigate("/admin", { replace: true });
    };

    return (
        <div className="-mx-4 -mt-6 flex min-h-screen items-center justify-center bg-[#0F1830] px-4 text-white sm:-mx-6 lg:-mx-8">
            <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border border-[#2A3655] bg-[#172241] p-8 shadow-lg">
                <span className="inline-block rounded-lg bg-ball/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-ball">Adminpanel</span>
                <h1 className="mt-3 text-2xl font-extrabold">Logga in som admin</h1>
                <p className="mt-1 text-sm text-[#A3AEC4]">Endast behöriga administratörer har åtkomst.</p>

                {error && <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

                <div className="mt-6 space-y-4">
                    <div>
                        <label htmlFor="admin-email" className="block text-sm font-semibold text-[#A3AEC4]">
                            E-post
                        </label>
                        <input
                            id="admin-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1.5 h-12 w-full rounded-xl border border-[#2A3655] bg-[#0F1830] px-4 text-white outline-none focus:border-[#8AB0E3]"
                        />
                    </div>

                    <div>
                        <label htmlFor="admin-password" className="block text-sm font-semibold text-[#A3AEC4]">
                            Lösenord
                        </label>
                        <input
                            id="admin-password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1.5 h-12 w-full rounded-xl border border-[#2A3655] bg-[#0F1830] px-4 text-white outline-none focus:border-[#8AB0E3]"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 h-12 w-full rounded-xl bg-ball font-bold text-[#0F1830] transition hover:brightness-95 disabled:opacity-50"
                >
                    {submitting ? "Loggar in …" : "Logga in"}
                </button>
            </form>
        </div>
    );
};

export default AdminLoginPage;
