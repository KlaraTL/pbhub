import { supabase } from "../lib/supabaseClient";
import type { Venue } from "../types/venue.types";

const VENUE_SELECT = `
  id, name, area, address, city, type, price, image_url, website_url,
  games ( id, starts_at, level, max_players, game_participants ( count ) )
`;

// Hämtar platserna i en ort, med deras kommande spel
export const getVenuesInCity = async (city: string) => {
    const { data, error } = await supabase
        .from("venues")
        .select(VENUE_SELECT)
        .eq("city", city)
        .gte("games.starts_at", new Date().toISOString())
        .order("name")
        .order("starts_at", { referencedTable: "games" });

    if (error) console.log("Kunde inte hämta platser:", error);
    return (data ?? []) as unknown as Venue[];
};

// Söker platser över alla orter på namn, område eller ort
export const searchVenues = async (query: string) => {
    const clean = query.trim();
    if (!clean) return [] as Venue[];

    const pattern = `%${clean}%`;
    const { data, error } = await supabase
        .from("venues")
        .select(VENUE_SELECT)
        .or(`name.ilike.${pattern},area.ilike.${pattern},city.ilike.${pattern}`)
        .gte("games.starts_at", new Date().toISOString())
        .order("name")
        .order("starts_at", { referencedTable: "games" });

    if (error) console.log("Kunde inte söka platser:", error);
    return (data ?? []) as unknown as Venue[];
};
