import { Item } from "../../domain/entities/Item";
import { DatabaseClient } from "../ports/DatabaseClient";

export interface MatchCandidate {
  id: string;
  title: string;
  itemStatus: string;
  category: string;
  aggregateScore: number;
  titleSimilarity: number;
  embeddingSimilarity: number;
}

export class MatchItemUseCase {
  constructor(private readonly databaseClient: DatabaseClient) {}

  async execute(newItem: Item): Promise<MatchCandidate[]> {
    const counterpartStatus = newItem.itemStatus === "lost" ? "found" : "lost";
    const embeddingLiteral = newItem.embedding ? `[${newItem.embedding.join(",")}]` : null;

    return this.databaseClient.query<MatchCandidate>(
      `
        with candidate_scores as (
          select
            id,
            title,
            item_status as "itemStatus",
            category,
            similarity(title, $1) as "titleSimilarity",
            case
              when $2::vector is null or embedding is null then 0
              else greatest(0, 1 - (embedding <=> $2::vector))
            end as "embeddingSimilarity",
            case when category = $3::item_category then 1 else 0 end as "categorySimilarity"
          from public.items
          where item_status = $4::item_status
            and id <> coalesce($5::uuid, gen_random_uuid())
        )
        select
          id,
          title,
          "itemStatus",
          category,
          round(
            (
              ("categorySimilarity" * 0.30) +
              ("titleSimilarity" * 0.35) +
              ("embeddingSimilarity" * 0.35)
            )::numeric,
            4
          ) as "aggregateScore",
          round("titleSimilarity"::numeric, 4) as "titleSimilarity",
          round("embeddingSimilarity"::numeric, 4) as "embeddingSimilarity"
        from candidate_scores
        where (
          ("categorySimilarity" * 0.30) +
          ("titleSimilarity" * 0.35) +
          ("embeddingSimilarity" * 0.35)
        ) >= 0.75
        order by "aggregateScore" desc
        limit 10
      `,
      [
        newItem.title,
        embeddingLiteral,
        newItem.category,
        counterpartStatus,
        newItem.id ?? null
      ]
    );
  }
}

