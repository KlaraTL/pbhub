import { supabase } from "../lib/supabaseClient";
import type { Coach } from "../types/coach.types";

// Hämtar coacherna som tränar på minst en plats i orten (eller alla orter om city är tom)
export const getCoachesInCity = async (city: string) => {
    const cleanCity = city.trim();
    let query = supabase
        .from("coaches")
        .select(
            `
      id, name, levels, kind, price, contact,
      coach_venues!inner ( venues!inner ( id, name, city ) )
    `,
        )
        .order("name");

    if (cleanCity) {
        query = query.eq("coach_venues.venues.city", cleanCity);
    }

    const { data, error } = await query;

    if (error) console.log("Kunde inte hämta coacher:", error);
    return (data ?? []) as unknown as Coach[];
};

export const searchCoaches = async (query: string) => {
    const q = query.trim();
    if (!q) return [];

    const { data, error } = await supabase
        .from("coaches")
        .select(
            `
      id, name, levels, kind, price, contact,
      coach_venues!inner ( venues!inner ( id, name, city ) )
    `,
        )
        .order("name");

    if (error) console.log("Kunde inte söka coacher:", error);
    return ((data ?? []) as unknown as Coach[]).filter((c) => {
        const lower = q.toLowerCase();
        return (
            c.name.toLowerCase().includes(lower) ||
            c.coach_venues.some(
                (cv) => cv.venues?.name.toLowerCase().includes(lower) || cv.venues?.city.toLowerCase().includes(lower),
            )
        );
    });
};