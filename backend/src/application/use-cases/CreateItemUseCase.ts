import { Item, ItemCategory, ItemStatus } from "../../domain/entities/Item";
import { AppDataGateway, FeedItemRecord } from "../ports/AppDataGateway";
import { DatabaseClient } from "../ports/DatabaseClient";
import { MatchItemUseCase, MatchCandidate } from "./MatchItemUseCase";

export interface CreateItemCommand {
  ownerUserId: string;
  title: string;
  description: string;
  category: ItemCategory;
  itemStatus: Extract<ItemStatus, "lost" | "found">;
  locationIdentifier: string;
  imageUrl: string;
  embedding?: number[] | null;
}

interface PersistedItemRecord extends FeedItemRecord {}

export class CreateItemUseCase {
  constructor(
    private readonly databaseClient: DatabaseClient,
    private readonly matchItemUseCase: MatchItemUseCase,
    private readonly appDataGateway?: AppDataGateway
  ) {}

  async execute(command: CreateItemCommand): Promise<{ item: PersistedItemRecord; matches: MatchCandidate[] }> {
    const item = Item.create(command);
    const embeddingLiteral = item.embedding ? `[${item.embedding.join(",")}]` : null;

    try {
      const [persistedItem] = await this.databaseClient.query<PersistedItemRecord>(
        `
          insert into public.items (
            owner_user_id,
            title,
            description,
            category,
            item_status,
            location_identifier,
          image_url,
          embedding
        )
        values ($1, $2, $3, $4::item_category, $5::item_status, $6, $7, $8::vector)
          returning
            id,
            owner_user_id as "ownerUserId",
            title,
            description,
            category,
            item_status as "itemStatus",
            location_identifier as "locationIdentifier",
            image_url as "imageUrl",
            created_at as "createdAt"
        `,
        [
          item.ownerUserId,
          item.title,
          item.description,
          item.category,
          item.itemStatus,
          item.locationIdentifier,
          item.imageUrl,
          embeddingLiteral
        ]
      );

      const matches = await this.matchItemUseCase.execute(
        Item.create({
          ...command,
          id: persistedItem.id
        })
      );

      return { item: persistedItem, matches };
    } catch (error) {
      if (!this.appDataGateway) {
        throw error;
      }

      const persistedItem = await this.appDataGateway.createItem(command);
      const matches = await this.appDataGateway.matchItem({
        ...command,
        id: persistedItem.id
      });

      return { item: persistedItem, matches };
    }
  }
}
