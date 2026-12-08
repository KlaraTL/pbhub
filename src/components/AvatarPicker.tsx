import { useRef, useState, type ChangeEvent } from "react";
import { uploadUserAvatar, validateAvatarFile } from "../lib/avatar";

interface AvatarPickerProps {
    userId?: string | null;
    currentUrl?: string | null;
    onUploaded?: (newUrl: string) => void | Promise<void>;
    onFilePicked?: (file: File) => void;
    label?: string;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({ userId, currentUrl, onUploaded, onFilePicked, label = "Välj profilbild" }) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setError(null);
        const validationError = validateAvatarFile(file);
        if (validationError) {
            setError(validationError);
            return;
        }

        const localUrl = URL.createObjectURL(file);
        setPreview(localUrl);

        // Sign up: inget userId ännu -> spara filen i parent-formuläret
        if (!userId) {
            onFilePicked?.(file);
            return;
        }

        // Profilsidan: userId finns -> ladda upp direkt
        setLoading(true);
        try {
            const newUrl = await uploadUserAvatar(userId, file);
            setPreview(newUrl);
            await onUploaded?.(newUrl);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Kunde inte ladda upp bilden.");
        } finally {
            setLoading(false);
        }
    };

    const imageToShow = preview || currentUrl;

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-4">
                {imageToShow && <img src={imageToShow} alt="Profilbild" className="h-16 w-16 rounded-full object-cover" />}
                <button
                    type="button"
                    disabled={loading}
                    onClick={() => inputRef.current?.click()}
                    className="rounded-xl border border-[#2A3655] bg-[#172241] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                    {loading ? "Laddar upp..." : label}
                </button>
            </div>
            <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            {error && <p className="text-sm text-red-400">{error}</p>}
        </div>
    );
};
