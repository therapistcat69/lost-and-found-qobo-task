import { Pool, QueryResultRow } from "pg";
import { DatabaseClient } from "../../application/ports/DatabaseClient";

export class PostgresDatabaseClient implements DatabaseClient {
  constructor(private readonly pool: Pool) {}

  async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    const result = await this.pool.query<T & QueryResultRow>(sql, params);
    return result.rows;
  }
}
