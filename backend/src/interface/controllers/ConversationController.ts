import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import { env } from "../../infrastructure/config/env";

interface CreateConversationBody {
  item_id?: string;
  inquirer_id?: string;
}

interface SendMessageBody {
  message_text?: string;
}

interface ConversationRow {
  id: string;
  item_id: string;
  inquirer_id: string;
  created_at: string;
  owner_last_read_at?: string | null;
  inquirer_last_read_at?: string | null;
}

interface InquirerProfileRow {
  id: string;
  student_id: string;
  campus_location: string;
  contact_preference: string;
}

interface ItemRow {
  id: string;
  owner_user_id: string;
  item_status: string;
}

interface ConversationWithInquirerRow extends ConversationRow {
  inquirer?: InquirerProfileRow[] | null;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  message_text: string;
  created_at: string;
}

interface InboxConversationRow extends ConversationRow {
  item?: {
    id: string;
    owner_user_id: string;
    title: string;
    category: string;
    location_identifier: string;
    image_url: string;
    item_status: string;
    created_at: string;
  } | null;
  latest_message?: MessageRow | null;
  unread: boolean;
}

function createAdminClient(): SupabaseClient {
  const { supabaseUrl, supabaseServiceRoleKey } = env;

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

function getAuthenticatedUserId(request: Request<any, any, any, any, any>): string {
  const userId = request.authenticatedUserId;
  if (!userId) {
    throw new Error("Authentication required.");
  }

  return userId;
}

function normalizeRouteParam(param: string | string[] | undefined): string {
  return typeof param === "string" ? param.trim() : "";
}

export class ConversationController {
  private readonly supabase: SupabaseClient;

  constructor() {
    this.supabase = createAdminClient();
  }

  private async getItemById(itemId: string): Promise<ItemRow> {
    const { data, error } = await this.supabase
      .from("items")
      .select("id, owner_user_id, item_status")
      .eq("id", itemId)
      .single();

    if (error || !data) {
      throw new Error("Item not found.");
    }

    return data as ItemRow;
  }

  private async getConversationById(conversationId: string): Promise<ConversationRow> {
    const { data, error } = await this.supabase
      .from("conversations")
      .select("id, item_id, inquirer_id, created_at, owner_last_read_at, inquirer_last_read_at")
      .eq("id", conversationId)
      .single();

    if (error || !data) {
      throw new Error("Conversation not found.");
    }

    return data as ConversationRow;
  }

  private async markConversationRead(conversation: ConversationRow, userId: string): Promise<void> {
    const patch =
      userId === conversation.inquirer_id
        ? { inquirer_last_read_at: new Date().toISOString() }
        : { owner_last_read_at: new Date().toISOString() };

    const { error } = await this.supabase.from("conversations").update(patch).eq("id", conversation.id);

    if (error) {
      throw new Error(error.message);
    }
  }

  private async assertConversationAccess(conversation: ConversationRow, userId: string): Promise<ItemRow> {
    const item = await this.getItemById(conversation.item_id);
    const allowed = conversation.inquirer_id === userId || item.owner_user_id === userId;

    if (!allowed) {
      throw new Error("You do not have access to this conversation.");
    }

    return item;
  }

  listItemConversations = async (request: Request, response: Response) => {
    try {
      const itemId = normalizeRouteParam(request.params.itemId);
      const authenticatedUserId = getAuthenticatedUserId(request);

      if (!itemId) {
        response.status(400).json({ message: "itemId is required." });
        return;
      }

      const item = await this.getItemById(itemId);
      const isOwner = item.owner_user_id === authenticatedUserId;

      const query = this.supabase
        .from("conversations")
        .select("id, item_id, inquirer_id, created_at, owner_last_read_at, inquirer_last_read_at, inquirer:users(id, student_id, campus_location, contact_preference)")
        .eq("item_id", itemId)
        .order("created_at", { ascending: true });

      const result = isOwner ? query : query.eq("inquirer_id", authenticatedUserId);
      const { data, error } = await result;

      if (error) {
        throw new Error(error.message);
      }

      const conversations = (data ?? []).map((conversation) => ({
        ...conversation,
        inquirer: Array.isArray(conversation.inquirer) ? conversation.inquirer : conversation.inquirer ? [conversation.inquirer] : null
      }));

      response.json({
        item,
        conversations: conversations as ConversationWithInquirerRow[]
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load item conversations.";
      response.status(message.includes("access") ? 403 : 404).json({ message });
    }
  };

  listInboxConversations = async (request: Request, response: Response) => {
    try {
      const authenticatedUserId = getAuthenticatedUserId(request);

      const { data: conversations, error: conversationsError } = await this.supabase
        .from("conversations")
        .select(
          "id, item_id, inquirer_id, created_at, owner_last_read_at, inquirer_last_read_at, item:items(id, owner_user_id, title, category, location_identifier, image_url, item_status, created_at)"
        );

      if (conversationsError) {
        throw new Error(conversationsError.message);
      }

      const conversationIds = (conversations ?? []).map((conversation) => conversation.id);
      const { data: messages, error: messagesError } = conversationIds.length
        ? await this.supabase
            .from("messages")
            .select("id, conversation_id, sender_id, message_text, created_at")
            .in("conversation_id", conversationIds)
            .order("created_at", { ascending: true })
        : { data: [], error: null };

      if (messagesError) {
        throw new Error(messagesError.message);
      }

      const latestMessagesByConversation = new Map<string, MessageRow>();
      (messages ?? []).forEach((message) => {
        latestMessagesByConversation.set(message.conversation_id, message as MessageRow);
      });

      const inbox = (conversations ?? [])
        .filter((conversation) => {
          const item = Array.isArray(conversation.item) ? conversation.item[0] : conversation.item;
          return conversation.inquirer_id === authenticatedUserId || item?.owner_user_id === authenticatedUserId;
        })
        .map((conversation) => {
          const item = Array.isArray(conversation.item) ? conversation.item[0] : conversation.item;
        const latestMessage = latestMessagesByConversation.get(conversation.id) ?? null;
        const readAt =
          authenticatedUserId === conversation.inquirer_id ? conversation.inquirer_last_read_at : conversation.owner_last_read_at;
        const unread = Boolean(
          latestMessage &&
            latestMessage.sender_id !== authenticatedUserId &&
            (!readAt || new Date(latestMessage.created_at).getTime() > new Date(readAt).getTime())
        );

        return {
          ...conversation,
          item,
          latest_message: latestMessage,
          unread
        } as InboxConversationRow;
        });

      response.json({
        conversations: inbox,
        unreadCount: inbox.filter((conversation) => conversation.unread).length
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load inbox conversations.";
      response.status(message.includes("access") ? 403 : 400).json({ message });
    }
  };

  createConversation = async (request: Request<unknown, unknown, CreateConversationBody>, response: Response) => {
    try {
      const itemId = typeof request.body.item_id === "string" ? request.body.item_id.trim() : "";
      const authenticatedUserId = getAuthenticatedUserId(request);
      const bodyInquirerId = typeof request.body.inquirer_id === "string" ? request.body.inquirer_id.trim() : "";

      console.log("[conversation:create] incoming request", {
        item_id: itemId,
        inquirer_id: bodyInquirerId,
        authenticatedUserId
      });

      if (!itemId) {
        response.status(400).json({ message: "item_id and inquirer_id are required." });
        return;
      }

      if (bodyInquirerId && bodyInquirerId !== authenticatedUserId) {
        console.warn("[conversation:create] body inquirer_id does not match authenticated user; using authenticated user id.");
      }

      const inquirerId = authenticatedUserId;

      const item = await this.getItemById(itemId);
      const { data: profile, error: profileError } = await this.supabase
        .from("users")
        .select("id")
        .eq("id", inquirerId)
        .maybeSingle();

      if (profileError) {
        throw new Error(profileError.message);
      }

      if (!profile) {
        response.status(400).json({ message: "Complete your profile before starting a conversation." });
        return;
      }

      if (item.item_status === "resolved" || item.item_status === "returned") {
        response.status(409).json({ message: "This item has been successfully returned. Chat is now closed." });
        return;
      }

      if (item.owner_user_id === authenticatedUserId) {
        response.status(400).json({ message: "You cannot create a conversation for your own item." });
        return;
      }

      const existingConversation = await this.supabase
        .from("conversations")
        .select("id, item_id, inquirer_id, created_at")
        .eq("item_id", itemId)
        .eq("inquirer_id", inquirerId)
        .maybeSingle();

      if (existingConversation.error) {
        throw new Error(existingConversation.error.message);
      }

      if (existingConversation.data) {
        response.json(existingConversation.data);
        return;
      }

      const created = await this.supabase
        .from("conversations")
        .insert({
          item_id: itemId,
          inquirer_id: inquirerId
        })
        .select("id, item_id, inquirer_id, created_at")
        .single();

      if (created.error || !created.data) {
        throw new Error(created.error?.message ?? "Unable to create conversation.");
      }

      console.log("[conversation:create] created conversation", created.data);

      response.status(201).json(created.data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to create conversation.";
      response.status(400).json({ message });
    }
  };

  listMessages = async (request: Request, response: Response) => {
    try {
      const conversationId = normalizeRouteParam(request.params.conversationId);
      const authenticatedUserId = getAuthenticatedUserId(request);

      if (!conversationId) {
        response.status(400).json({ message: "conversationId is required." });
        return;
      }

      const conversation = await this.getConversationById(conversationId);
      await this.assertConversationAccess(conversation, authenticatedUserId);
      await this.markConversationRead(conversation, authenticatedUserId);

      const { data, error } = await this.supabase
        .from("messages")
        .select("id, conversation_id, sender_id, message_text, created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (error) {
        throw new Error(error.message);
      }

      response.json({
        conversation,
        messages: (data ?? []) as MessageRow[]
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load conversation messages.";
      response.status(message.includes("access") ? 403 : 404).json({ message });
    }
  };

  sendMessage = async (request: Request, response: Response) => {
    try {
      const conversationId = normalizeRouteParam(request.params.conversationId);
      const messageText = typeof request.body?.message_text === "string" ? request.body.message_text.trim() : "";
      const authenticatedUserId = getAuthenticatedUserId(request);

      if (!conversationId) {
        response.status(400).json({ message: "conversationId is required." });
        return;
      }

      if (!messageText) {
        response.status(400).json({ message: "message_text is required." });
        return;
      }

      const conversation = await this.getConversationById(conversationId);
      const item = await this.assertConversationAccess(conversation, authenticatedUserId);

      if (item.item_status === "resolved" || item.item_status === "returned") {
        response.status(409).json({ message: "This item has been successfully returned. Chat is now closed." });
        return;
      }

      const created = await this.supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_id: authenticatedUserId,
          message_text: messageText
        })
        .select("id, conversation_id, sender_id, message_text, created_at")
        .single();

      if (created.error || !created.data) {
        throw new Error(created.error?.message ?? "Unable to send message.");
      }

      response.status(201).json({ message: created.data });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send message.";
      response.status(message.includes("access") ? 403 : 400).json({ message });
    }
  };
}
