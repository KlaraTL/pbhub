import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface VenueRow {
    id: string;
    name: string;
    city: string;
    area?: string | null;
    address?: string | null;
    type?: string | null;
    price?: string | null;
    image_url?: string | null;
}

interface CoachRow {
    id: string;
    name: string;
    city?: string | null;
    levels?: string[] | null;
    kind?: string | null;
    price?: string | null;
    contact?: string | null;
    coach_venues?: { venue_id: string; venues?: { name: string } | null }[];
}

const emptyVenueForm = {
    name: "",
    city: "",
    area: "",
    address: "",
    type: "Inomhus",
    price: "",
    imageUrl: "",
};

const emptyCoachForm = {
    name: "",
    city: "",
    levels: "",
    kind: "",
    price: "",
    contact: "",
    venueIds: [] as string[],
};

const inputCls =
    "mt-1 h-11 w-full rounded-xl border border-[#2A3655] bg-[#0F1830] px-3.5 text-white outline-none focus:border-[#8AB0E3]";
const btnPrimary =
    "h-11 rounded-xl bg-[#D9F24B] px-5 font-bold text-[#0F1830] transition hover:brightness-95 disabled:opacity-50";

const AdminDashboardPage = () => {
    const [tab, setTab] = useState<"venues" | "coaches">("venues");
    const [venues, setVenues] = useState<VenueRow[]>([]);
    const [coaches, setCoaches] = useState<CoachRow[]>([]);
    const [msg, setMsg] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const [venueFormOpen, setVenueFormOpen] = useState(false);
    const [editingVenueId, setEditingVenueId] = useState<string | null>(null);
    const [venueForm, setVenueForm] = useState(emptyVenueForm);

    const [coachFormOpen, setCoachFormOpen] = useState(false);
    const [editingCoachId, setEditingCoachId] = useState<string | null>(null);
    const [coachForm, setCoachForm] = useState(emptyCoachForm);

    const loadData = async () => {
        const [vRes, cRes] = await Promise.all([
            supabase.from("venues").select("*").order("name"),
            supabase.from("coaches").select("*, coach_venues(venue_id, venues(name))").order("name"),
        ]);
        setVenues((vRes.data ?? []) as VenueRow[]);
        setCoaches((cRes.data ?? []) as CoachRow[]);
    };

    useEffect(() => {
        let active = true;
        Promise.all([
            supabase.from("venues").select("*").order("name"),
            supabase.from("coaches").select("*, coach_venues(venue_id, venues(name))").order("name"),
        ]).then(([vRes, cRes]) => {
            if (!active) return;
            setVenues((vRes.data ?? []) as VenueRow[]);
            setCoaches((cRes.data ?? []) as CoachRow[]);
        });
        return () => {
            active = false;
        };
    }, []);

    // --- Banor ---
    const openNewVenue = () => {
        setEditingVenueId(null);
        setVenueForm(emptyVenueForm);
        setVenueFormOpen(true);
    };

    const closeVenueForm = () => {
        setEditingVenueId(null);
        setVenueForm(emptyVenueForm);
        setVenueFormOpen(false);
    };

    const startEditVenue = (v: VenueRow) => {
        setEditingVenueId(v.id);
        setVenueForm({
            name: v.name,
            city: v.city,
            area: v.area ?? "",
            address: v.address ?? "",
            type: v.type || "Inomhus",
            price: v.price ?? "",
            imageUrl: v.image_url ?? "",
        });
        setVenueFormOpen(true);
    };

    const saveVenue = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            name: venueForm.name.trim(),
            city: venueForm.city.trim(),
            area: venueForm.area.trim() || null,
            address: venueForm.address.trim() || null,
            type: venueForm.type,
            price: venueForm.price.trim() || null,
            image_url: venueForm.imageUrl.trim() || null,
        };

        const { error } = editingVenueId
            ? await supabase.from("venues").update(payload).eq("id", editingVenueId)
            : await supabase.from("venues").insert(payload);

        setMsg(error ? error.message : editingVenueId ? "Banan uppdaterades." : "Banan lades till.");
        if (!error) {
            closeVenueForm();
            await loadData();
        }
    };

    const handleDeleteVenue = async (id: string) => {
        if (confirmDeleteId !== id) return setConfirmDeleteId(id);
        setConfirmDeleteId(null);
        const { error } = await supabase.from("venues").delete().eq("id", id);
        setMsg(error ? error.message : "Banan togs bort.");
        if (!error) await loadData();
    };

    // --- Coacher ---
    const openNewCoach = () => {
        setEditingCoachId(null);
        setCoachForm(emptyCoachForm);
        setCoachFormOpen(true);
    };

    const closeCoachForm = () => {
        setEditingCoachId(null);
        setCoachForm(emptyCoachForm);
        setCoachFormOpen(false);
    };

    const startEditCoach = (c: CoachRow) => {
        setEditingCoachId(c.id);
        setCoachForm({
            name: c.name,
            city: c.city ?? "",
            levels: (c.levels ?? []).join(", "),
            kind: c.kind ?? "",
            price: c.price ?? "",
            contact: c.contact ?? "",
            venueIds: (c.coach_venues ?? []).map((x) => x.venue_id),
        });
        setCoachFormOpen(true);
    };

    const toggleCoachVenue = (venueId: string) => {
        setCoachForm((prev) => ({
            ...prev,
            venueIds: prev.venueIds.includes(venueId)
                ? prev.venueIds.filter((id) => id !== venueId)
                : [...prev.venueIds, venueId],
        }));
    };

    const saveCoach = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            name: coachForm.name.trim(),
            city: coachForm.city.trim() || null,
            levels: coachForm.levels.split(",").map((s) => s.trim()).filter(Boolean),
            kind: coachForm.kind.trim(),
            price: coachForm.price.trim() || null,
            contact: coachForm.contact.trim() || null,
        };

        let targetCoachId = editingCoachId;

        if (editingCoachId) {
            const { error } = await supabase.from("coaches").update(payload).eq("id", editingCoachId);
            if (error) return setMsg(error.message);
            await supabase.from("coach_venues").delete().eq("coach_id", editingCoachId);
        } else {
            const { data, error } = await supabase.from("coaches").insert(payload).select("id").single();
            if (error || !data) return setMsg(error?.message ?? "Fel");
            targetCoachId = data.id;
        }

        if (targetCoachId && coachForm.venueIds.length) {
            await supabase
                .from("coach_venues")
                .insert(coachForm.venueIds.map((venue_id) => ({ coach_id: targetCoachId, venue_id })));
        }

        setMsg(editingCoachId ? "Coachen uppdaterades." : "Coachen lades till.");
        closeCoachForm();
        await loadData();
    };

    const handleDeleteCoach = async (id: string) => {
        if (confirmDeleteId !== id) return setConfirmDeleteId(id);
        setConfirmDeleteId(null);
        await supabase.from("coach_venues").delete().eq("coach_id", id);
        const { error } = await supabase.from("coaches").delete().eq("id", id);
        setMsg(error ? error.message : "Coachen togs bort.");
        if (!error) await loadData();
    };

    const renderDeleteButton = (id: string, onDelete: (id: string) => void) => {
        const isConfirming = confirmDeleteId === id;
        return (
            <button
                type="button"
                onClick={() => onDelete(id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    isConfirming
                        ? "border-red-400 bg-red-600 text-white"
                        : "border-red-400/30 bg-red-500/10 text-red-200"
                }`}
            >
                {isConfirming ? "Bekräfta ta bort" : "Ta bort"}
            </button>
        );
    };

    return (
        <div className="min-h-full bg-[#0F1830] px-4 py-10 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-5xl">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-3xl font-extrabold">Adminpanel</h1>
                    <button
                        type="button"
                        onClick={tab === "venues" ? openNewVenue : openNewCoach}
                        className={btnPrimary}
                    >
                        {tab === "venues" ? "+ Lägg till bana" : "+ Lägg till coach"}
                    </button>
                </div>

                <div className="mt-5 flex gap-3">
                    {(["venues", "coaches"] as const).map((t) => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => {
                                setTab(t);
                                setMsg(null);
                                setConfirmDeleteId(null);
                            }}
                            className={`h-10 rounded-xl px-4 text-sm font-bold ${
                                tab === t ? "bg-ball text-[#0F1830]" : "border border-[#2A3655] bg-[#172241]"
                            }`}
                        >
                            {t === "venues" ? `Banor (${venues.length})` : `Coacher (${coaches.length})`}
                        </button>
                    ))}
                </div>

                {msg && <p className="mt-4 rounded-xl border border-[#2A3655] bg-[#172241] p-3 text-sm text-ball">{msg}</p>}

                {tab === "venues" ? (
                    <div className="mt-6 space-y-5">
                        {venueFormOpen && (
                            <form onSubmit={saveVenue} className="space-y-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-5">
                                <h2 className="font-bold">{editingVenueId ? "Redigera bana" : "Ny bana"}</h2>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <input
                                        required
                                        placeholder="Namn *"
                                        value={venueForm.name}
                                        onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        required
                                        placeholder="Ort *"
                                        value={venueForm.city}
                                        onChange={(e) => setVenueForm({ ...venueForm, city: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Område"
                                        value={venueForm.area}
                                        onChange={(e) => setVenueForm({ ...venueForm, area: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Adress"
                                        value={venueForm.address}
                                        onChange={(e) => setVenueForm({ ...venueForm, address: e.target.value })}
                                        className={inputCls}
                                    />
                                    <select
                                        value={venueForm.type}
                                        onChange={(e) => setVenueForm({ ...venueForm, type: e.target.value })}
                                        className={inputCls}
                                    >
                                        <option value="Inomhus">Inomhus</option>
                                        <option value="Utomhus">Utomhus</option>
                                    </select>
                                    <input
                                        placeholder="Pris (t.ex. Gratis eller 160)"
                                        value={venueForm.price}
                                        onChange={(e) => setVenueForm({ ...venueForm, price: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Bild-URL"
                                        value={venueForm.imageUrl}
                                        onChange={(e) => setVenueForm({ ...venueForm, imageUrl: e.target.value })}
                                        className={`${inputCls} sm:col-span-2`}
                                    />
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <button type="submit" className={btnPrimary}>
                                        {editingVenueId ? "Spara" : "Lägg till"}
                                    </button>
                                    <button type="button" onClick={closeVenueForm} className="h-11 rounded-xl border border-[#2A3655] px-4 text-sm">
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
                                            {[v.city, v.area, v.address, v.type, v.price].filter(Boolean).join(" · ")}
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
                                        {renderDeleteButton(v.id, handleDeleteVenue)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="mt-6 space-y-5">
                        {coachFormOpen && (
                            <form onSubmit={saveCoach} className="space-y-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-5">
                                <h2 className="font-bold">{editingCoachId ? "Redigera coach" : "Ny coach"}</h2>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <input
                                        required
                                        placeholder="Namn *"
                                        value={coachForm.name}
                                        onChange={(e) => setCoachForm({ ...coachForm, name: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Ort"
                                        value={coachForm.city}
                                        onChange={(e) => setCoachForm({ ...coachForm, city: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Nivåer (t.ex. Nybörjare, Medel)"
                                        value={coachForm.levels}
                                        onChange={(e) => setCoachForm({ ...coachForm, levels: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        required
                                        placeholder="Lektionstyp (t.ex. Privat, Grupp)"
                                        value={coachForm.kind}
                                        onChange={(e) => setCoachForm({ ...coachForm, kind: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Pris (t.ex. 500 kr/h)"
                                        value={coachForm.price}
                                        onChange={(e) => setCoachForm({ ...coachForm, price: e.target.value })}
                                        className={inputCls}
                                    />
                                    <input
                                        placeholder="Kontakt (e-post eller hemsida)"
                                        value={coachForm.contact}
                                        onChange={(e) => setCoachForm({ ...coachForm, contact: e.target.value })}
                                        className={inputCls}
                                    />
                                </div>
                                <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-[#2A3655] bg-[#0F1830] p-3 text-sm">
                                    {venues.map((v) => (
                                        <label key={v.id} className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={coachForm.venueIds.includes(v.id)}
                                                onChange={() => toggleCoachVenue(v.id)}
                                                className="accent-ball"
                                            />
                                            <span>
                                                {v.name} ({v.city})
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <button type="submit" className={btnPrimary}>
                                        {editingCoachId ? "Spara" : "Lägg till"}
                                    </button>
                                    <button type="button" onClick={closeCoachForm} className="h-11 rounded-xl border border-[#2A3655] px-4 text-sm">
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
                                const levelsText = (c.levels ?? []).join(", ");
                                return (
                                    <div
                                        key={c.id}
                                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2A3655] bg-[#172241] p-4"
                                    >
                                        <div>
                                            <p className="font-bold">{c.name}</p>
                                            <p className="text-sm text-[#A3AEC4]">
                                                {[c.city, levelsText, c.kind, c.price, c.contact].filter(Boolean).join(" · ")}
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
                                            {renderDeleteButton(c.id, handleDeleteCoach)}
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