export interface DatabaseClient {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
}

