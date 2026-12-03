import type { Profile } from "../context/AuthContext";
import { supabase } from "../lib/supabaseClient";
import type { Game, GameDetails, MyGame } from "../types/game.types";

export type VenueOption = {
    id: string;
    name: string;
    area: string;
    city: string;
    price?: string | null;
};

export type UpdateGameInput = {
    venue_id: string;
    starts_at: string;
    ends_at: string;
    level: string;
    form: string;
    max_players: number;
    about: string | null;
    organizer_name?: string | null;
};

// Hämtar kommande spel i en ort (eller i alla orter om city är tom), sorterade på tid
export const getGames = async (city: string) => {
    let query = supabase
        .from("games")
        .select(
            `
      id, starts_at, ends_at, level, form, max_players,
      venues!inner ( name, area, city, type, image_url ),
      game_participants ( count )
    `,
        )
        .gte("starts_at", new Date().toISOString())
        .order("starts_at");

    const cleanCity = city.trim();
    if (cleanCity && cleanCity !== "Alla Orter") {
        query = query.eq("venues.city", cleanCity);
    }

    const { data, error } = await query;

    if (error) console.log("Kunde inte hämta spel:", error);
    return (data ?? []) as unknown as Game[];
};

export const getGame = async (id: string) => {
    const { data, error } = await supabase
        .from("games")
        .select(
            `
      id, venue_id, starts_at, ends_at, level, form, max_players, about, organizer_id, organizer_name,
      venues ( name, area, city, type, price, image_url ),
      profiles!games_organizer_id_fkey ( username ),
      game_participants ( user_id, profiles ( username, level ) )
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

// Alla platser, till listan i formuläret
export const getVenues = async (): Promise<VenueOption[]> => {
    const { data, error } = await supabase.from("venues").select("id, name, area, city, price").order("city").order("name");

    if (error) console.log("Kunde inte hämta platser:", error);
    return (data ?? []) as VenueOption[];
};

// Skapar en ny plats (och lägger till orten i cities om den saknas) och returnerar dess id
export const createVenue = async (venue: { name: string; area: string; city: string; type?: string; price?: string | null }) => {
    const cleanCity = venue.city.trim();
    const cleanArea = venue.area.trim() || cleanCity;
    const cleanName = venue.name.trim();

    // Säkerställ att orten finns i cities-tabellen innan vi skapar platsen
    const { error: cityError } = await supabase.from("cities").upsert({ name: cleanCity }, { onConflict: "name", ignoreDuplicates: true });

    if (cityError) {
        return { id: undefined, error: cityError };
    }

    const { data, error } = await supabase
        .from("venues")
        .insert({
            name: cleanName,
            area: cleanArea,
            city: cleanCity,
            type: venue.type ?? "Inomhus",
            price: venue.price?.trim() || null,
        })
        .select("id")
        .single();

    return { id: data?.id as string | undefined, error };
};

// Uppdaterar bankostnaden på en befintlig plats
export const updateVenuePrice = async (venueId: string, price: string | null) => {
    const { error } = await supabase.from("venues").update({ price }).eq("id", venueId);
    return { error };
};

// Skapar ett spel och returnerar det nya spelets id
export const createGame = async (game: {
    venue_id: string;
    organizer_id: string;
    organizer_name: string | null;
    starts_at: string;
    ends_at: string;
    level: string;
    form: string;
    max_players: number;
    about: string | null;
}) => {
    const { data, error } = await supabase.from("games").insert(game).select("id").single();
    return { id: data?.id as string | undefined, error };
};

// Uppdaterar ett befintligt spel
export const updateGame = async (gameId: string, updates: UpdateGameInput) => {
    const { data, error } = await supabase.from("games").update(updates).eq("id", gameId).select("id").single();

    return { id: data?.id as string | undefined, error };
};

export const deleteGame = async (gameId: string) => {
    const { error } = await supabase.from("games").delete().eq("id", gameId);

    return { error };
};

// Hämtar alla spel som en användare är med i, både kommande och tidigare
export const getMyGames = async (userId: string) => {
    const { data, error } = await supabase
        .from("games")
        .select(
            `
      id, starts_at, ends_at, level, form, max_players, organizer_id,
      venues ( name, area, city, type, image_url ),
      me:game_participants!inner ( user_id ),
      game_participants ( count )
    `,
        )
        .eq("me.user_id", userId)
        .order("starts_at");

    if (error) console.log("Kunde inte hämta mina spel:", error);
    return (data ?? []) as unknown as MyGame[];
};

// Hämtar spelarna i en ort. Bara inloggade får läsa profiler, enligt regeln i databasen.
export const getPlayersInCity = async (city: string) => {
    const { data, error } = await supabase
        .from("profiles")
        .select("id, username, level, city, role, avatar_url")
        .eq("city", city)
        .order("username");

    if (error) console.log("Kunde inte hämta spelare:", error);
    return (data ?? []) as Profile[];
};

export const getAllPlayers = async () => {
    const { data, error } = await supabase.from("profiles").select("*").order("username");

    if (error) console.log("Kunde inte hämta alla spelare:", error);
    return (data ?? []) as Profile[];
};