import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { ConversationInboxEntry } from "../types";

interface InboxApiConversation {
  id: string;
  item_id: string;
  inquirer_id: string;
  created_at: string;
  unread: boolean;
  item: {
    id: string;
    owner_user_id: string;
    title: string;
    category: ConversationInboxEntry["item"]["category"];
    location_identifier: string;
    image_url: string;
    item_status: ConversationInboxEntry["item"]["itemStatus"];
    created_at: string;
  };
  latest_message?: {
    id: string;
    sender_id: string;
    message_text: string;
    created_at: string;
  } | null;
}

function mapInboxConversation(conversation: InboxApiConversation): ConversationInboxEntry {
  return {
    id: conversation.id,
    itemId: conversation.item_id,
    inquirerId: conversation.inquirer_id,
    createdAt: conversation.created_at,
    unread: conversation.unread,
    item: {
      id: conversation.item.id,
      ownerUserId: conversation.item.owner_user_id,
      title: conversation.item.title,
      category: conversation.item.category,
      itemStatus: conversation.item.item_status,
      locationIdentifier: conversation.item.location_identifier,
      imageUrl: conversation.item.image_url,
      createdAt: conversation.item.created_at
    },
    latestMessage: conversation.latest_message
      ? {
          id: conversation.latest_message.id,
          senderId: conversation.latest_message.sender_id,
          messageText: conversation.latest_message.message_text,
          createdAt: conversation.latest_message.created_at
        }
      : null
  };
}

export function useConversationInbox(token?: string) {
  const [conversations, setConversations] = useState<ConversationInboxEntry[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setConversations([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    api
      .get<{ conversations: InboxApiConversation[]; unreadCount: number }>("/conversations", token)
      .then((payload) => {
        setConversations(payload.conversations.map(mapInboxConversation));
        setUnreadCount(payload.unreadCount);
        setError(null);
      })
      .catch((requestError: Error) => {
        setConversations([]);
        setUnreadCount(0);
        setError(requestError.message);
      })
      .finally(() => setLoading(false));
  }, [token]);

  return { conversations, unreadCount, loading, error, setConversations, setUnreadCount };
}
