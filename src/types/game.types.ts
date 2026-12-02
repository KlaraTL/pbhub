export interface Message {
    id: number;
    conversation_id: string;
    sender_id: string;
    body: string;
    created_at: string;
    read_at: string | null;
}

export interface ConversationItem {
    id: string;
    other: { id: string; username: string };
    lastMessage: Message | null;
    unread: number;
}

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

    profiles: { username: string } | null;

    game_participants: {
        user_id: string;
        profiles: { username: string; level: Level } | null;
    }[];
}

export interface MyGame extends Game {
    organizer_id: string;
}