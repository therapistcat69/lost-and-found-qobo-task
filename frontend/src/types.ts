export type ItemStatus = "lost" | "found" | "resolved" | "returned";
export type ActiveItemStatus = Extract<ItemStatus, "lost" | "found">;
export type ItemCategory = "electronics" | "documentation" | "apparel" | "academic";

export interface FeedItem {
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

export interface MatchCandidate {
  id: string;
  title: string;
  itemStatus: string;
  category: string;
  aggregateScore: number;
  titleSimilarity: number;
  embeddingSimilarity: number;
}

export interface ConversationInboxItem {
  id: string;
  ownerUserId: string;
  title: string;
  category: ItemCategory;
  itemStatus: ItemStatus;
  locationIdentifier: string;
  imageUrl: string;
  createdAt: string;
}

export interface ConversationInboxEntry {
  id: string;
  itemId: string;
  inquirerId: string;
  createdAt: string;
  unread: boolean;
  item: ConversationInboxItem;
  latestMessage?: {
    id: string;
    senderId: string;
    messageText: string;
    createdAt: string;
  } | null;
}
