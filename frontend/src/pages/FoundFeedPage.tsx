import { useState } from "react";
import { Session } from "@supabase/supabase-js";
import { FeedFilterBar, FeedFilterState } from "../components/FeedFilterBar";
import { FeedList } from "../components/FeedList";
import { ItemDetailModal } from "../components/ItemDetailModal";
import { ItemComposer } from "../components/ItemComposer";
import { useItemsFeed } from "../hooks/useItemsFeed";
import { FeedItem } from "../types";

interface FoundFeedPageProps {
  session: Session;
}

export function FoundFeedPage({ session }: FoundFeedPageProps) {
  const [filters, setFilters] = useState<FeedFilterState>({
    status: "found",
    category: "all",
    location: "all",
    timeframe: "all"
  });
  const { items, setItems, loading, error } = useItemsFeed(filters, session.access_token);
  const [selectedItem, setSelectedItem] = useState<FeedItem | null>(null);

  const handleCreated = (item: FeedItem) => {
    setItems((currentItems) => [item, ...currentItems]);
  };

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      <div className="xl:col-span-12">
        <FeedFilterBar value={filters} onChange={setFilters} />
      </div>

      <div className="xl:col-span-7">
        <FeedList
          title="Found item feed"
          eyebrow="Ready for reclamation"
          items={items}
          loading={loading}
          error={error}
          onItemClick={setSelectedItem}
          currentUserId={session.user.id}
          onMessageOwner={setSelectedItem}
        />
      </div>
      <div className="xl:col-span-5">
        <ItemComposer session={session} status="found" onCreated={handleCreated} />
      </div>

      <ItemDetailModal item={selectedItem} session={session} open={Boolean(selectedItem)} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
