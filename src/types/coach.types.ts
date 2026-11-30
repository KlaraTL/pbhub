export interface Coach {
    id: string;
    name: string;
    levels: ("nyb" | "med" | "avc")[];
    kind: "Privat" | "Grupp" | "Privat och grupp";
    price: string | null;
    contact: string | null;
    coach_venues: {
        venues: { id: string; name: string; city: string } | null;
    }[];
}
