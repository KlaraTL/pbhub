import { supabase } from "../lib/supabaseClient";
import type { Venue } from "../types/venue.types";

// Hämtar platserna i en ort, med deras kommande spel
export const getVenuesInCity = async (city: string) => {
    const { data, error } = await supabase
        .from("venues")
        .select(
            `
      id, name, area, address, city, type, price, image_url,
      games ( id, starts_at, level, max_players, game_participants ( count ) )
    `,
        )
        .eq("city", city)
        .gte("games.starts_at", new Date().toISOString())
        .order("name")
        .order("starts_at", { referencedTable: "games" });

    if (error) console.log("Kunde inte hämta platser:", error);
    return (data ?? []) as unknown as Venue[];
};
