import { AppDataGateway, CounterRecord, CreateItemRecordInput, FeedItemRecord } from "../../application/ports/AppDataGateway";
import { MatchCandidate } from "../../application/use-cases/MatchItemUseCase";
import { ListItemsFilters } from "../../application/ports/AppDataGateway";
import { supabaseAdmin } from "./SupabaseAdminClient";

interface SupabaseItemRow {
  id: string;
  owner_user_id: string;
  title: string;
  description: string;
  category: FeedItemRecord["category"];
  item_status: FeedItemRecord["itemStatus"];
  location_identifier: string;
  image_url: string;
  created_at: string;
}

function assertSupabaseAdmin() {
  if (!supabaseAdmin) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for the Supabase fallback gateway.");
  }

  return supabaseAdmin;
}

function mapItemRow(row: SupabaseItemRow): FeedItemRecord {
  return {
    id: row.id,
    ownerUserId: row.owner_user_id,
    title: row.title,
    description: row.description,
    category: row.category,
    itemStatus: row.item_status,
    locationIdentifier: row.location_identifier,
    imageUrl: row.image_url,
    createdAt: row.created_at
  };
}

function scoreCandidate(
  title: string,
  category: string,
  candidate: SupabaseItemRow
): MatchCandidate {
  const normalizedTitle = title.trim().toLowerCase();
  const candidateTitle = candidate.title.trim().toLowerCase();
  const titleTokens = new Set(normalizedTitle.split(/\s+/).filter(Boolean));
  const candidateTokens = new Set(candidateTitle.split(/\s+/).filter(Boolean));
  const overlappingTokenCount = [...titleTokens].filter((token) => candidateTokens.has(token)).length;
  const maxTokenCount = Math.max(titleTokens.size, candidateTokens.size, 1);
  const titleSimilarity = overlappingTokenCount / maxTokenCount;
  const categorySimilarity = candidate.category === category ? 1 : 0;
  const embeddingSimilarity = 0;
  const aggregateScore = Number(
    ((categorySimilarity * 0.3) + (titleSimilarity * 0.35) + (embeddingSimilarity * 0.35)).toFixed(4)
  );

  return {
    id: candidate.id,
    title: candidate.title,
    itemStatus: candidate.item_status,
    category: candidate.category,
    aggregateScore,
    titleSimilarity: Number(titleSimilarity.toFixed(4)),
    embeddingSimilarity
  };
}

export class SupabaseAppDataGateway implements AppDataGateway {
  async listItems(filters: ListItemsFilters): Promise<FeedItemRecord[]> {
    const client = assertSupabaseAdmin();
    let query = client
      .from("items")
      .select("id, owner_user_id, title, description, category, item_status, location_identifier, image_url, created_at")
      .order("created_at", { ascending: false });

    if (filters.status && filters.status !== "all") {
      query = query.eq("item_status", filters.status);
    }

    if (filters.category && filters.category !== "all") {
      query = query.eq("category", filters.category);
    }

    if (filters.location && filters.location !== "all") {
      query = query.eq("location_identifier", filters.location);
    }

    if (filters.timeframe && filters.timeframe !== "all") {
      const cutoffDate = new Date();
      switch (filters.timeframe) {
        case "24h":
          cutoffDate.setHours(cutoffDate.getHours() - 24);
          break;
        case "week":
          cutoffDate.setDate(cutoffDate.getDate() - 7);
          break;
        case "month":
          cutoffDate.setMonth(cutoffDate.getMonth() - 1);
          break;
      }

      query = query.gte("created_at", cutoffDate.toISOString());
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return (data as SupabaseItemRow[]).map(mapItemRow);
  }

  async getFoundCounter(): Promise<CounterRecord> {
    const client = assertSupabaseAdmin();
    const { data, error } = await client
      .from("found_item_stats")
      .select("total_active_found_count, updated_at")
      .eq("singleton", true)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return {
      totalActiveFoundCount: data?.total_active_found_count ?? 0,
      updatedAt: data?.updated_at ?? new Date().toISOString()
    };
  }

  async createItem(input: CreateItemRecordInput): Promise<FeedItemRecord> {
    const client = assertSupabaseAdmin();
    const { data, error } = await client
      .from("items")
      .insert({
        owner_user_id: input.ownerUserId,
        title: input.title,
        description: input.description,
        category: input.category,
        item_status: input.itemStatus,
        location_identifier: input.locationIdentifier,
        image_url: input.imageUrl,
        embedding: input.embedding ?? null
      })
      .select("id, owner_user_id, title, description, category, item_status, location_identifier, image_url, created_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return mapItemRow(data as SupabaseItemRow);
  }

  async matchItem(input: CreateItemRecordInput & { id?: string }): Promise<MatchCandidate[]> {
    const client = assertSupabaseAdmin();
    const counterpartStatus = input.itemStatus === "lost" ? "found" : "lost";
    const { data, error } = await client
      .from("items")
      .select("id, owner_user_id, title, description, category, item_status, location_identifier, image_url, created_at")
      .eq("item_status", counterpartStatus)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      throw new Error(error.message);
    }

    return ((data as SupabaseItemRow[]) ?? [])
      .filter((candidate) => candidate.id !== input.id)
      .map((candidate) => scoreCandidate(input.title, input.category, candidate))
      .filter((candidate) => candidate.aggregateScore >= 0.3)
      .sort((left, right) => right.aggregateScore - left.aggregateScore)
      .slice(0, 10);
  }
}
