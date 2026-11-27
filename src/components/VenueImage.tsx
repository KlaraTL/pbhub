// Visar platsens bild om den finns, annars en platshållare
const VenueImage = ({ src, name }: { src: string | null; name: string }) => {
    if (src) {
        return <img src={src} alt={name} className="h-full w-full object-cover" />;
    }

    return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#1E2A47] text-[#A3AEC4]">
            <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="9" cy="10" r="1.6" />
                <path d="M21 16l-5-5-9 8" />
            </svg>
            <span className="text-xs font-semibold">Bild kommer</span>
        </div>
    );
};

export default VenueImage;
