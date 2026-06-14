import { ItemCategory, ItemStatus } from "../../domain/entities/Item";
import { MatchCandidate } from "../use-cases/MatchItemUseCase";

export interface FeedItemRecord {
  id: string;
  ownerUserId: string;
  title: string;
  description: string;
  category: ItemCategory;
  itemStatus: ItemStatus;
  locationIdentifier: string;
  imageUrl: string;
  createdAt: string;
}

export interface CounterRecord {
  totalActiveFoundCount: number;
  updatedAt: string;
}

export interface CreateItemRecordInput {
  ownerUserId: string;
  title: string;
  description: string;
  category: ItemCategory;
  itemStatus: Extract<ItemStatus, "lost" | "found">;
  locationIdentifier: string;
  imageUrl: string;
  embedding?: number[] | null;
}

export interface ListItemsFilters {
  status?: ItemStatus | "all";
  category?: ItemCategory | "all";
  location?: string | "all";
  timeframe?: "all" | "24h" | "week" | "month";
}

export interface AppDataGateway {
  listItems(filters: ListItemsFilters): Promise<FeedItemRecord[]>;
  getFoundCounter(): Promise<CounterRecord>;
  createItem(input: CreateItemRecordInput): Promise<FeedItemRecord>;
  matchItem(input: CreateItemRecordInput & { id?: string }): Promise<MatchCandidate[]>;
}
