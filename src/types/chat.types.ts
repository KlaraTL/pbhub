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
    other: { id: string; username: string; avatar_url?: string | null };
    lastMessage: Message | null;
    unread: number;
}