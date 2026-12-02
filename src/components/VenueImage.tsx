import { useState } from "react";
import venueImg from "../assets/venueImg.png";

// Visar platsens bild om den finns, annars standardbilden venueImg.png
const VenueImage = ({ src, name }: { src: string | null; name: string }) => {
    const [failed, setFailed] = useState(false);
    const imageSrc = !failed && src?.trim() ? src.trim() : venueImg;

    return <img src={imageSrc} alt={name} onError={() => setFailed(true)} className="h-full w-full object-cover" />;
};

export default VenueImage;
