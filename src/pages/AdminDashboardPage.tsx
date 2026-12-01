import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface VenueRow {
    id: string;
    name: string;
    city: string;
    area?: string | null;
    address?: string | null;
    indoor?: boolean | null;
    price?: number | null;
    image_url?: string | null;
}

interface CoachRow {
    id: string;
    name: string;
    city?: string | null;
    specialty?: string | null;
    levels?: string | null;
    lesson_type?: string | null;
    price?: number | null;
    contact?: string | null;
    coach_venues?: { venue_id: string; venues?: { name: string } | null }[];
}

const inputCls = "mt-1 h-11 w-full rounded-xl border border-[#2A3655] bg-[#0F1830] px-3.5 text-white outline-none focus:border-[#8AB0E3]";
const btnPrimary = "h-11 rounded-xl bg-[#D9F24B] px-5 font-bold text-[#0F1830] transition hover:brightness-95 disabled:opacity-50";

const AdminDashboardPage = () => {
    const [tab, setTab] = useState<"venues" | "coaches">("venues");
    const [venues, setVenues] = useState<VenueRow[]>([]);
    const [coaches, setCoaches] = useState<CoachRow[]>([]);
    const [msg, setMsg] = useState<string | null>(null);

    // Bana-state
    const [venueFormOpen, setVenueFormOpen] = useState(false);
    const [confirmDeleteVenueId, setConfirmDeleteVenueId] = useState<string | null>(null);
    const [venueId, setVenueId] = useState<string | null>(null);
    const [vName, setVName] = useState("");
    const [vCity, setVCity] = useState("");
    const [vArea, setVArea] = useState("");
    const [vAddress, setVAddress] = useState("");
    const [vIndoor, setVIndoor] = useState(true);
    const [vPrice, setVPrice] = useState("");
    const [vImageUrl, setVImageUrl] = useState("");

    // Coach-state
    const [coachFormOpen, setCoachFormOpen] = useState(false);
    const [confirmDeleteCoachId, setConfirmDeleteCoachId] = useState<string | null>(null);
    const [coachId, setCoachId] = useState<string | null>(null);
    const [cName, setCName] = useState("");
    const [cCity, setCCity] = useState("");
    const [cSpec, setCSpec] = useState("");
    const [cLevels, setCLevels] = useState("");
    const [cLessonType, setCLessonType] = useState("");
    const [cPrice, setCPrice] = useState("");
    const [cContact, setCContact] = useState("");
    const [cVenues, setCVenues] = useState<string[]>([]);

    const load = useCallback(async () => {
        const [vRes, cRes] = await Promise.all([
            supabase.from("venues").select("*").order("name"),
            supabase.from("coaches").select("*, coach_venues(venue_id, venues(name))").order("name"),
        ]);
        setVenues((vRes.data ?? []) as VenueRow[]);
        setCoaches((cRes.data ?? []) as CoachRow[]);
    }, []);

    useEffect(() => {
        let cancelled = false;

        const init = async () => {
            const [vRes, cRes] = await Promise.all([
                supabase.from("venues").select("*").order("name"),
                supabase.from("coaches").select("*, coach_venues(venue_id, venues(name))").order("name"),
            ]);
            if (cancelled) return;
            setVenues((vRes.data ?? []) as VenueRow[]);
            setCoaches((cRes.data ?? []) as CoachRow[]);
        };

        init();

        return () => {
            cancelled = true;
        };
    }, []);

    const resetVenue = () => {
        setVenueId(null);
        setVName("");
        setVCity("");
        setVArea("");
        setVAddress("");
        setVIndoor(true);
        setVPrice("");
        setVImageUrl("");
        setVenueFormOpen(false);
    };

    const startEditVenue = (v: VenueRow) => {
        setVenueId(v.id);
        setVName(v.name);
        setVCity(v.city);
        setVArea(v.area ?? "");
        setVAddress(v.address ?? "");
        setVIndoor(v.indoor ?? true);
        setVPrice(v.price != null ? String(v.price) : "");
        setVImageUrl(v.image_url ?? "");
        setVenueFormOpen(true);
    };

    const saveVenue = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsedPrice = vPrice.trim() ? Number(vPrice) : null;
        const payload = {
            name: vName.trim(),
            city: vCity.trim(),
            area: vArea.trim() || null,
            address: vAddress.trim() || null,
            indoor: vIndoor,
            price: parsedPrice,
            image_url: vImageUrl.trim() || null,
        };
        const { error } = venueId ? await supabase.from("venues").update(payload).eq("id", venueId) : await supabase.from("venues").insert(payload);

        setMsg(error ? error.message : venueId ? "Banan uppdaterades." : "Banan lades till.");
        if (!error) {
            resetVenue();
            load();
        }
    };

    const handleDeleteVenue = async (id: string) => {
        if (confirmDeleteVenueId !== id) {
            setConfirmDeleteVenueId(id);
            return;
        }
        setConfirmDeleteVenueId(null);
        const { error } = await supabase.from("venues").delete().eq("id", id);
        setMsg(error ? error.message : "Banan togs bort.");
        if (!error) load();
    };

    const resetCoach = () => {
        setCoachId(null);
        setCName("");
        setCCity("");
        setCSpec("");
        setCLevels("");
        setCLessonType("");
        setCPrice("");
        setCContact("");
        setCVenues([]);
        setCoachFormOpen(false);
    };

    const startEditCoach = (c: CoachRow) => {
        setCoachId(c.id);
        setCName(c.name);
        setCCity(c.city ?? "");
        setCSpec(c.specialty ?? "");
        setCLevels(c.levels ?? "");
        setCLessonType(c.lesson_type ?? "");
        setCPrice(c.price != null ? String(c.price) : "");
        setCContact(c.contact ?? "");
        setCVenues((c.coach_venues ?? []).map((x) => x.venue_id));
        setCoachFormOpen(true);
    };

    const saveCoach = async (e: React.FormEvent) => {
        e.preventDefault();
        const parsedPrice = cPrice.trim() ? Number(cPrice) : null;
        const payload = {
            name: cName.trim(),
            city: cCity.trim() || null,
            specialty: cSpec.trim() || null,
            levels: cLevels.trim() || null,
            lesson_type: cLessonType.trim() || null,
            price: parsedPrice,
            contact: cContact.trim() || null,
        };

        if (coachId) {
            const { error } = await supabase.from("coaches").update(payload).eq("id", coachId);
            if (error) return setMsg(error.message);
            await supabase.from("coach_venues").delete().eq("coach_id", coachId);
            if (cVenues.length) await supabase.from("coach_venues").insert(cVenues.map((venue_id) => ({ coach_id: coachId, venue_id })));
            setMsg("Coachen uppdaterades.");
        } else {
            const { data, error } = await supabase.from("coaches").insert(payload).select("id").single();
            if (error || !data) return setMsg(error?.message ?? "Fel");
            if (cVenues.length) await supabase.from("coach_venues").insert(cVenues.map((venue_id) => ({ coach_id: data.id, venue_id })));
            setMsg("Coachen lades till.");
        }

        resetCoach();
        load();
    };

    const handleDeleteCoach = async (id: string) => {
        if (confirmDeleteCoachId !== id) {
            setConfirmDeleteCoachId(id);
            return;
        }
        setConfirmDeleteCoachId(null);
        await supabase.from("coach_venues").delete().eq("coach_id", id);
        const { error } = await supabase.from("coaches").delete().eq("id", id);
        setMsg(error ? error.message : "Coachen togs bort.");
        if (!error) load();
    };

    return (
        <div className="min-h-full bg-[#0F1830] px-4 py-10 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-3xl font-extrabold">Adminpanel</h1>
                    {tab === "venues" ? (
                        <button
                            type="button"
                            onClick={() => {
                                if (venueFormOpen && !venueId) {
                                    resetVenue();
                                } else {
                                    setVenueId(null);
                                    setVName("");
                                    setVCity("");
                                    setVArea("");
                                    setVAddress("");
                                    setVIndoor(true);
                                    setVPrice("");
                                    setVImageUrl("");
                                    setVenueFormOpen(true);
                                }
                            }}
                            className={btnPrimary}
                        >
                            + Lägg till bana
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => {
                                if (coachFormOpen && !coachId) {
                                    resetCoach();
                                } else {
                                    setCoachId(null);
                                    setCName("");
                                    setCCity("");
                                    setCSpec("");
                                    setCLevels("");
                                    setCLessonType("");
                                    setCPrice("");
                                    setCContact("");
                                    setCVenues([]);
                                    setCoachFormOpen(true);
                                }
                            }}
                            className={btnPrimary}
                        >
                            + Lägg till coach
                        </button>
                    )}
                </div>

                <div className="mt-5 flex gap-3">
                    {(["venues", "coaches"] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => {
                                setTab(t);
                                setMsg(null);
                                setConfirmDeleteVenueId(null);
                                setConfirmDeleteCoachId(null);
                            }}
                            className={`h-10 rounded-xl px-4 text-sm font-bold ${
                                tab === t ? "bg-[#D9F24B] text-[#0F1830]" : "border border-[#2A3655] bg-[#172241]"
                            }`}
                        >
                            {t === "venues" ? `Banor (${venues.length})` : `Coacher (${coaches.length})`}
                        </button>
                    ))}
                </div>

                {msg && <p className="mt-4 rounded-xl border border-[#2A3655] bg-[#172241] p-3 text-sm text-[#D9F24B]">{msg}</p>}

                {tab === "venues" ? (
                    <div className="mt-6 space-y-5">
                        {venueFormOpen && (
                            <form onSubmit={saveVenue} className="space-y-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-5">
                                <h2 className="font-bold">{venueId ? "Redigera bana" : "Ny bana"}</h2>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <input
                                        required
                                        placeholder="Namn *"
                                        value={vName}
                                        onChange={(e) => setVName(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input
                                        required
                                        placeholder="Ort *"
                                        value={vCity}
                                        onChange={(e) => setVCity(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input placeholder="Område" value={vArea} onChange={(e) => setVArea(e.target.value)} className={inputCls} />
                                    <input placeholder="Adress" value={vAddress} onChange={(e) => setVAddress(e.target.value)} className={inputCls} />
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        placeholder="Pris (kr)"
                                        value={vPrice}
                                        onChange={(e) => setVPrice(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Bild-URL"
                                        value={vImageUrl}
                                        onChange={(e) => setVImageUrl(e.target.value)}
                                        className={inputCls}
                                    />
                                </div>
                                <label className="flex items-center gap-2 pt-1 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={vIndoor}
                                        onChange={(e) => setVIndoor(e.target.checked)}
                                        className="accent-[#D9F24B]"
                                    />
                                    <span>Inomhusbana (avmarkerad = utomhus)</span>
                                </label>
                                <div className="flex gap-2 pt-2">
                                    <button type="submit" className={btnPrimary}>
                                        {venueId ? "Spara" : "Lägg till"}
                                    </button>
                                    <button type="button" onClick={resetVenue} className="h-11 rounded-xl border border-[#2A3655] px-4 text-sm">
                                        Avbryt
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="space-y-2.5">
                            {venues.map((v) => (
                                <div
                                    key={v.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-4"
                                >
                                    <div>
                                        <p className="font-bold">{v.name}</p>
                                        <p className="text-sm text-[#A3AEC4]">
                                            {v.city}
                                            {v.area ? ` · ${v.area}` : ""}
                                            {v.address ? ` · ${v.address}` : ""}
                                            {v.indoor !== undefined && v.indoor !== null ? ` · ${v.indoor ? "Inomhus" : "Utomhus"}` : ""}
                                            {v.price != null ? ` · ${v.price} kr` : ""}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => startEditVenue(v)}
                                            className="rounded-lg border border-[#2A3655] px-3 py-1.5 text-xs font-bold text-[#8AB0E3]"
                                        >
                                            Redigera
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteVenue(v.id)}
                                            className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                                confirmDeleteVenueId === v.id
                                                    ? "border-red-400 bg-red-600 text-white"
                                                    : "border-red-400/30 bg-red-500/10 text-red-200"
                                            }`}
                                        >
                                            {confirmDeleteVenueId === v.id ? "Bekräfta ta bort" : "Ta bort"}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="mt-6 space-y-5">
                        {coachFormOpen && (
                            <form onSubmit={saveCoach} className="space-y-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-5">
                                <h2 className="font-bold">{coachId ? "Redigera coach" : "Ny coach"}</h2>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <input
                                        required
                                        placeholder="Namn *"
                                        value={cName}
                                        onChange={(e) => setCName(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input placeholder="Ort" value={cCity} onChange={(e) => setCCity(e.target.value)} className={inputCls} />
                                    <input
                                        placeholder="Nivåer (t.ex. Nybörjare, Medel)"
                                        value={cLevels}
                                        onChange={(e) => setCLevels(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Lektionstyp (t.ex. Privat, Grupp)"
                                        value={cLessonType}
                                        onChange={(e) => setCLessonType(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        placeholder="Pris (kr)"
                                        value={cPrice}
                                        onChange={(e) => setCPrice(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Kontakt (e-post eller hemsida)"
                                        value={cContact}
                                        onChange={(e) => setCContact(e.target.value)}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Inriktning"
                                        value={cSpec}
                                        onChange={(e) => setCSpec(e.target.value)}
                                        className={`${inputCls} sm:col-span-2`}
                                    />
                                </div>
                                <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-[#2A3655] bg-[#0F1830] p-3 text-sm">
                                    {venues.map((v) => (
                                        <label key={v.id} className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={cVenues.includes(v.id)}
                                                onChange={() =>
                                                    setCVenues((prev) => (prev.includes(v.id) ? prev.filter((id) => id !== v.id) : [...prev, v.id]))
                                                }
                                                className="accent-[#D9F24B]"
                                            />
                                            <span>
                                                {v.name} ({v.city})
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <button type="submit" className={btnPrimary}>
                                        {coachId ? "Spara" : "Lägg till"}
                                    </button>
                                    <button type="button" onClick={resetCoach} className="h-11 rounded-xl border border-[#2A3655] px-4 text-sm">
                                        Avbryt
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="space-y-2.5">
                            {coaches.map((c) => {
                                const names = (c.coach_venues ?? [])
                                    .map((x) => x.venues?.name)
                                    .filter(Boolean)
                                    .join(", ");
                                return (
                                    <div
                                        key={c.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-4"
                                    >
                                        <div>
                                            <p className="font-bold">{c.name}</p>
                                            <p className="text-sm text-[#A3AEC4]">
                                                {[c.city, c.levels, c.lesson_type, c.price != null ? `${c.price} kr` : null, c.contact, c.specialty]
                                                    .filter(Boolean)
                                                    .join(" · ")}
                                            </p>
                                            {names && <p className="mt-1 text-xs text-[#8AB0E3]">Banor: {names}</p>}
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => startEditCoach(c)}
                                                className="rounded-lg border border-[#2A3655] px-3 py-1.5 text-xs font-bold text-[#8AB0E3]"
                                            >
                                                Redigera
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteCoach(c.id)}
                                                className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                                    confirmDeleteCoachId === c.id
                                                        ? "border-red-400 bg-red-600 text-white"
                                                        : "border-red-400/30 bg-red-500/10 text-red-200"
                                                }`}
                                            >
                                                {confirmDeleteCoachId === c.id ? "Bekräfta ta bort" : "Ta bort"}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboardPage;
