import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { FeedItem } from "../types";
import { FeedFilterState, FeedFilterCategory } from "../components/FeedFilterBar";

function mapCategory(category: FeedFilterCategory): string | undefined {
  switch (category) {
    case "electronics":
    case "documentation":
    case "apparel":
      return category;
    case "keys_wallets":
      return "electronics";
    case "books_calculators":
      return "academic";
    case "others":
    case "all":
      return undefined;
  }
}

export function useItemsFeed(filters: FeedFilterState, token?: string) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const params = new URLSearchParams();
    params.set("status", filters.status);
    const category = mapCategory(filters.category);
    if (category) {
      params.set("category", category);
    }
    if (filters.location !== "all") {
      params.set("location", filters.location);
    }
    if (filters.timeframe !== "all") {
      params.set("timeframe", filters.timeframe);
    }

    api
      .get<{ items: FeedItem[] }>(`/items?${params.toString()}`, token)
      .then((payload) => {
        setItems(payload.items);
        setError(null);
      })
      .catch((requestError: Error) => {
        setItems([]);
        setError(requestError.message);
      })
      .finally(() => setLoading(false));
  }, [filters, token]);

  return { items, setItems, loading, error };
}
