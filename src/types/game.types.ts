export type Level = "nyb" | "med" | "avc" | "alla";

export interface Game {
    id: string;
    starts_at: string;
    ends_at: string;
    level: Level;
    form: "Dubbel" | "Singel";
    max_players: number;
    venues: {
        name: string;
        area: string;
        city: string;
        type: "Inomhus" | "Utomhus";
        image_url: string | null;
    };
    game_participants: { count: number }[];
}

export interface GameDetails {
    id: string;
    venue_id: string;
    starts_at: string;
    ends_at: string;
    level: Level;
    form: "Dubbel" | "Singel";
    max_players: number;
    about: string | null;
    organizer_id: string;
    organizer_name: string | null;
    venues: {
        name: string;
        area: string;
        city: string;
        type: "Inomhus" | "Utomhus";
        price: string | null;
        image_url: string | null;
    };

    profiles: { first_name: string } | null;

    game_participants: {
        user_id: string;
        profiles: { first_name: string; level: Level } | null;
    }[];
}

export interface MyGame extends Game {
    organizer_id: string;
}
