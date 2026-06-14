import { DatabaseClient } from "../ports/DatabaseClient";
import { AppDataGateway, CounterRecord } from "../ports/AppDataGateway";

export class GetFoundItemCounterUseCase {
  constructor(
    private readonly databaseClient: DatabaseClient,
    private readonly appDataGateway?: AppDataGateway
  ) {}

  async execute(): Promise<CounterRecord> {
    try {
      const [counter] = await this.databaseClient.query<CounterRecord>(
        `
          select
            total_active_found_count as "totalActiveFoundCount",
            updated_at as "updatedAt"
          from public.found_item_stats
          where singleton = true
        `
      );

      return counter ?? { totalActiveFoundCount: 0, updatedAt: new Date().toISOString() };
    } catch (error) {
      if (!this.appDataGateway) {
        throw error;
      }

      return this.appDataGateway.getFoundCounter();
    }
  }
}
