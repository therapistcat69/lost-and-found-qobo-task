import { DatabaseClient } from "../ports/DatabaseClient";
import { AppDataGateway, FeedItemRecord, ListItemsFilters } from "../ports/AppDataGateway";

export interface FeedItemDto extends FeedItemRecord {}

export class ListItemsUseCase {
  constructor(
    private readonly databaseClient: DatabaseClient,
    private readonly appDataGateway?: AppDataGateway
  ) {}

  async execute(filters: ListItemsFilters): Promise<FeedItemDto[]> {
    try {
      const params: unknown[] = [];
      const conditions: string[] = [];

      if (filters.status && filters.status !== "all") {
        params.push(filters.status);
        conditions.push(`item_status = $${params.length}`);
      }

      if (filters.category && filters.category !== "all") {
        params.push(filters.category);
        conditions.push(`category = $${params.length}`);
      }

      if (filters.location && filters.location !== "all") {
        params.push(filters.location);
        conditions.push(`location_identifier = $${params.length}`);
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

        params.push(cutoffDate.toISOString());
        conditions.push(`created_at >= $${params.length}`);
      }

      const whereClause = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";

      return await this.databaseClient.query<FeedItemDto>(
        `
          select
            id,
            owner_user_id as "ownerUserId",
            title,
            description,
            category,
            item_status as "itemStatus",
            location_identifier as "locationIdentifier",
            image_url as "imageUrl",
            created_at as "createdAt"
          from public.items
          ${whereClause}
          order by created_at desc
        `,
        params
      );
    } catch (error) {
      if (!this.appDataGateway) {
        throw error;
      }

      return this.appDataGateway.listItems(filters);
    }
  }
}
