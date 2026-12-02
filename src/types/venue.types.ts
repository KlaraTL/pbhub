import type { Level } from "./game.types";

export interface Venue {
    id: string;
    name: string;
    area: string;
    address: string | null;
    city: string;
    type: "Inomhus" | "Utomhus";
    price: string | null;
    image_url: string | null;
    website_url?: string | null;
    games: {
        id: string;
        starts_at: string;
        level: Level;
        max_players: number;
        game_participants: { count: number }[];
    }[];
}
