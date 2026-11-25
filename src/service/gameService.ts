import { supabase } from "../lib/supabaseClient";
import type { Game, GameDetails } from "../types/game.types";

// Hämtar kommande spel i en ort, sorterade på tid (startsidan)
export const getGames = async (city: string) => {
    const { data, error } = await supabase
        .from("games")
        .select(
            `
      id, starts_at, ends_at, level, form, max_players,
      venues!inner ( name, area, city, type, image_url ),
      game_participants ( count )
    `,
        )
        .eq("venues.city", city)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at");

    if (error) console.log("Kunde inte hämta spel:", error);
    return (data ?? []) as unknown as Game[];
};

export const getGame = async (id: string) => {
    const { data, error } = await supabase
        .from("games")
        .select(
            `
      id, starts_at, ends_at, level, form, max_players, about, organizer_id, organizer_name,
      venues ( name, area, city, type, price, image_url ),
      profiles!games_organizer_id_fkey ( first_name ),
      game_participants ( user_id, profiles ( first_name, level ) )
    `,
        )
        .eq("id", id)
        .maybeSingle();

    if (error) {
        console.log("Kunde inte hämta spelet:", error);
        return null;
    }

    return data as unknown as GameDetails | null;
};

// Gå med i ett spel
export const joinGame = async (gameId: string, userId: string): Promise<void> => {
    const { error } = await supabase.from("game_participants").insert({ game_id: gameId, user_id: userId });

    if (error) throw error;
};

// Lämna ett spel
export const leaveGame = async (gameId: string, userId: string): Promise<void> => {
    const { error } = await supabase.from("game_participants").delete().eq("game_id", gameId).eq("user_id", userId);

    if (error) throw error;
};
