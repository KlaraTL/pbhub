import { supabase } from "../lib/supabaseClient";
import type { ConversationItem, Message } from "../types/chat.types";

// Hittar eller skapar en konversation med en annan spelare. Returnerar dess id.
export const startConversation = async (otherUserId: string) => {
    const { data, error } = await supabase.rpc("get_conversation", { p_other: otherUserId });
    if (error) console.log("Kunde inte starta konversationen:", error);
    return data as string | null;
};

// Skickar samma meddelande i 1-till-1-chatt till flera mottagare och returnerar första konversationens id
export const sendMessageToUsers = async (senderId: string, recipientIds: string[], body: string) => {
    const uniqueIds = [...new Set(recipientIds.filter((id) => id && id !== senderId))];
    let firstConversationId: string | null = null;
    let firstError: unknown = null;

    for (const otherUserId of uniqueIds) {
        const convId = await startConversation(otherUserId);
        if (!convId) {
            firstError = firstError ?? new Error("Kunde inte starta konversation.");
            continue;
        }
        if (!firstConversationId) firstConversationId = convId;

        const { error } = await sendMessage(convId, senderId, body);
        if (error && !firstError) {
            firstError = error;
        }
    }

    return { firstConversationId, error: firstError };
};

// Alla mina konversationer, med den andra personen, senaste meddelandet och antal olästa
export const getConversations = async (myId: string) => {
    const { data, error } = await supabase
        .from("conversations")
        .select(
            `
      id,
      a:profiles!conversations_user_a_fkey ( id, username, avatar_url ),
      b:profiles!conversations_user_b_fkey ( id, username, avatar_url ),
      messages ( id, conversation_id, sender_id, body, created_at, read_at )
    `,
        )
        .order("created_at", { referencedTable: "messages", ascending: false });

    if (error) console.log("Kunde inte hämta konversationer:", error);

    type Row = {
        id: string;
        a: { id: string; username: string; avatar_url?: string | null };
        b: { id: string; username: string; avatar_url?: string | null };
        messages: Message[];
    };

    const items: ConversationItem[] = ((data ?? []) as unknown as Row[]).map((row) => ({
        id: row.id,
        other: row.a.id === myId ? row.b : row.a,
        lastMessage: row.messages[0] ?? null,
        unread: row.messages.filter((m) => m.sender_id !== myId && !m.read_at).length,
    }));

    // Senaste konversationen först
    return items.sort((x, y) => new Date(y.lastMessage?.created_at ?? 0).getTime() - new Date(x.lastMessage?.created_at ?? 0).getTime());
};

// Alla meddelanden i en konversation, äldst först
export const getMessages = async (conversationId: string) => {
    const { data, error } = await supabase.from("messages").select("*").eq("conversation_id", conversationId).order("created_at");

    if (error) console.log("Kunde inte hämta meddelanden:", error);
    return (data ?? []) as Message[];
};

// Skickar ett meddelande och returnerar det
export const sendMessage = async (conversationId: string, senderId: string, body: string) => {
    const { data, error } = await supabase.from("messages").insert({ conversation_id: conversationId, sender_id: senderId, body }).select().single();
    return { message: data as Message | null, error };
};

// Markerar den andras meddelanden i en konversation som lästa
export const markAsRead = async (conversationId: string, myId: string) => {
    await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .neq("sender_id", myId)
        .is("read_at", null);
};

// Antal olästa meddelanden totalt, till den röda siffran i menyn
export const getUnreadCount = async (myId: string) => {
    const { count } = await supabase.from("messages").select("id", { count: "exact", head: true }).neq("sender_id", myId).is("read_at", null);
    return count ?? 0;
};