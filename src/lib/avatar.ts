import { supabase } from "./supabaseClient";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function validateAvatarFile(file: File): string | null {
    if (!file.type.startsWith("image/")) {
        return "Välj en bildfil (t.ex. JPG, PNG eller WebP).";
    }
    if (file.size > MAX_AVATAR_BYTES) {
        return "Profilbilden får vara max 2 MB.";
    }
    return null;
}

export async function uploadUserAvatar(userId: string, file: File): Promise<string> {
    const rawExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const ext = rawExt.replace(/[^a-z0-9]/g, "") || "jpg";
    const filePath = `${userId}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true, contentType: file.type });

    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
    const avatarUrl = `${data.publicUrl}?t=${Date.now()}`;

    const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", userId);

    if (updateError) throw new Error(updateError.message);

    return avatarUrl;
}