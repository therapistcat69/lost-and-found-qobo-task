import {
  FunctionCallingMode,
  GoogleGenerativeAI,
  SchemaType,
  type FunctionDeclaration,
  type FunctionCall
} from "@google/generative-ai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";

type ItemStatus = "lost" | "found";
type ItemCategory = "electronics" | "apparel" | "documentation" | "academic";

interface ChatRequestBody {
  message?: string;
  userMessage?: string;
}

interface ItemRow {
  id: string;
  title: string;
  description: string;
  category: ItemCategory | string;
  item_status: ItemStatus;
  location_identifier: string;
  image_url: string;
  created_at: string;
}

interface SearchCampusItemsArgs {
  item_status: ItemStatus;
  category?: string;
  search_term?: string;
}

interface SearchCampusItemsResult {
  items: ItemRow[];
  count: number;
  item_status: ItemStatus;
  category: string | null;
  search_term: string | null;
}

const SYSTEM_PROMPT = [
  "You are the official digital assistant for a University Campus Lost-and-Found platform. Follow these rules strictly:",
  "1. Be polite, concise, and helpful.",
  "2. If the user says 'hello' or asks what you do, introduce yourself briefly. Do NOT search the database.",
  "3. THE CLAIM PROCESS: If a user asks how to claim an item, tell them: 'To claim an item, navigate to the Found Feed, locate your item, and click the Claim button. You will then need to visit the Campus Security Desk with your Student ID to physically verify and retrieve the item.' Do NOT search the database for this.",
  "4. SEARCHING: If a user asks to find an item (e.g., 'where are my earbuds?'), extract ONLY the core noun/keyword (e.g., 'earbuds') and use the search_campus_items tool. Do not pass conversational filler words to the tool."
].join(" ");

const searchCampusItemsTool: FunctionDeclaration = {
  name: "search_campus_items",
  description: "Searches the campus database for lost or found items.",
  parameters: {
    type: SchemaType.OBJECT,
    properties: {
      item_status: {
        type: SchemaType.STRING,
        format: "enum",
        enum: ["lost", "found"],
        description: "Whether the user is asking about something lost or something found."
      },
      category: {
        type: SchemaType.STRING,
        description: "Optional category filter such as electronics, apparel, or documentation."
      },
      search_term: {
        type: SchemaType.STRING,
        description: "The specific, isolated keyword of the item being searched for (e.g., 'earbuds', 'charger', 'wallet'). Strip out all conversational words."
      }
    },
    required: ["item_status"]
  }
};

function createSupabaseClient(): SupabaseClient {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

function createGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return null;
  }

  const client = new GoogleGenerativeAI(apiKey);
  return client.getGenerativeModel({
    model: "gemini-1.5-flash",
    tools: [{ functionDeclarations: [searchCampusItemsTool] }],
    toolConfig: {
      functionCallingConfig: {
        mode: FunctionCallingMode.AUTO,
        allowedFunctionNames: ["search_campus_items"]
      }
    },
    systemInstruction: SYSTEM_PROMPT
  });
}

function extractUserMessage(body: ChatRequestBody): string {
  return (body.message ?? body.userMessage ?? "").trim();
}

function normalizeCategory(category: unknown): string | null {
  if (
    category === "electronics" ||
    category === "apparel" ||
    category === "documentation" ||
    category === "academic"
  ) {
    return category;
  }

  return null;
}

function sanitizeSearchTerm(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function summarizeItems(items: ItemRow[], searchTerm: string | null): string {
  if (items.length === 0) {
    return searchTerm
      ? `I could not find any matching ${searchTerm} items in the database yet.`
      : "I could not find a matching item in the database yet.";
  }

  const topItems = items.slice(0, 5);
  const lines = topItems.map((item) => {
    const when = new Date(item.created_at).toLocaleDateString();
    return `- ${item.title} (${item.category}) at ${item.location_identifier} on ${when}`;
  });

  return [`I found ${items.length} matching item${items.length === 1 ? "" : "s"}:`, ...lines].join("\n");
}

async function runCampusSearch(
  supabase: SupabaseClient,
  args: SearchCampusItemsArgs
): Promise<SearchCampusItemsResult> {
  const itemStatus = args.item_status;
  const category = normalizeCategory(args.category);
  const searchTerm = args.search_term ? sanitizeSearchTerm(args.search_term) : null;

  let query = supabase
    .from("items")
    .select("*")
    .eq("item_status", itemStatus)
    .order("created_at", { ascending: false })
    .limit(5);

  if (category) {
    query = query.eq("category", category);
  }

  if (searchTerm) {
    query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return {
    items: (data ?? []) as ItemRow[],
    count: data?.length ?? 0,
    item_status: itemStatus,
    category,
    search_term: searchTerm
  };
}

export class ChatController {
  private readonly supabase: SupabaseClient;
  private readonly model = createGeminiModel();

  constructor() {
    this.supabase = createSupabaseClient();
  }

  private async answerWithDatabaseOnly(message: string): Promise<string> {
    const searchTerm = sanitizeSearchTerm(message);
    const [foundResult, lostResult] = await Promise.all([
      runCampusSearch(this.supabase, { item_status: "found", search_term: searchTerm }),
      runCampusSearch(this.supabase, { item_status: "lost", search_term: searchTerm })
    ]);

    const merged = [...foundResult.items, ...lostResult.items];
    return summarizeItems(merged, searchTerm || null);
  }

  private async handleGeminiChat(message: string): Promise<string> {
    if (!this.model) {
      return this.answerWithDatabaseOnly(message);
    }

    const chat = this.model.startChat({
      history: [],
      tools: [{ functionDeclarations: [searchCampusItemsTool] }],
      toolConfig: {
        functionCallingConfig: {
          mode: FunctionCallingMode.AUTO,
          allowedFunctionNames: ["search_campus_items"]
        }
      },
      systemInstruction: SYSTEM_PROMPT
    });

    let response = await chat.sendMessage(message);

    for (let step = 0; step < 4; step += 1) {
      const functionCalls = response.response.functionCalls?.() ?? [];

      if (functionCalls.length === 0) {
        return response.response.text();
      }

      const executed = await Promise.all(
        functionCalls.map(async (call) => {
          if (call.name !== "search_campus_items") {
            throw new Error(`Unexpected function call: ${call.name}`);
          }

          const args = call.args as Partial<SearchCampusItemsArgs> & Record<string, unknown>;
          const result = await runCampusSearch(this.supabase, {
            item_status: args.item_status === "found" ? "found" : "lost",
            category: typeof args.category === "string" ? args.category : undefined,
            search_term: typeof args.search_term === "string" ? args.search_term : undefined
          });

          return {
            functionResponse: {
              name: call.name,
              response: result
            }
          };
        })
      );

      response = await chat.sendMessage(executed);
    }

    return this.answerWithDatabaseOnly(message);
  }

  private async handleChat(message: string): Promise<string> {
    try {
      return await this.handleGeminiChat(message);
    } catch (error) {
      console.error("Gemini function calling failed:", error);
      return this.answerWithDatabaseOnly(message);
    }
  }

  chat = async (request: Request<unknown, unknown, ChatRequestBody>, response: Response): Promise<void> => {
    const userMessage = extractUserMessage(request.body ?? {});

    if (!userMessage) {
      response.status(400).json({ message: "message is required" });
      return;
    }

    try {
      const reply = await this.handleChat(userMessage);
      response.json({ reply });
    } catch (error) {
      console.error("Chat controller failed:", error);
      response.status(500).json({
        message: "The campus assistant could not answer that request right now."
      });
    }
  };
}
