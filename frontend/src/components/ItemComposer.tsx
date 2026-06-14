import { ChangeEvent, FormEvent, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { api } from "../lib/api";
import { ActiveItemStatus, FeedItem, ItemCategory, ItemStatus, MatchCandidate } from "../types";

const categories: ItemCategory[] = ["electronics", "documentation", "apparel", "academic"];

interface ItemComposerProps {
  session: Session;
  status: ActiveItemStatus;
  onCreated: (item: FeedItem) => void;
}

export function ItemComposer({ session, status, onCreated }: ItemComposerProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ItemCategory>("electronics");
  const [locationIdentifier, setLocationIdentifier] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [matches, setMatches] = useState<MatchCandidate[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setImageUrl("");
      setImageName("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(String(reader.result ?? ""));
      setImageName(file.name);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!imageUrl) {
      setError("An image is required. Please upload a clear photo from your device.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = await api.post<{ item: FeedItem; matches: MatchCandidate[] }>(
        `/items/${status}`,
        {
          title,
          description,
          category,
          locationIdentifier,
          imageUrl
        },
        session.access_token
      );

      onCreated(payload.item);
      setMatches(payload.matches);
      setTitle("");
      setDescription("");
      setLocationIdentifier("");
      setImageUrl("");
      setImageName("");
      (event.currentTarget as HTMLFormElement).reset();
    } catch (submissionError) {
      setError((submissionError as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-[2rem] border border-white/[0.06] bg-slate-950/40 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.12)] backdrop-blur-2xl transition-all duration-300 hover:bg-white/[0.03]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-300/80">
            {status === "lost" ? "Report Loss" : "Report Found"}
          </p>
          <h3 className="mt-3 font-display text-2xl leading-[1.1] tracking-tight text-white">
            {status === "lost" ? "Create a lost-item bulletin" : "Register a found-item intake"}
          </h3>
        </div>
        <span className="rounded-full border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-widest text-white/60">
          Photo required
        </span>
      </div>

      <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 md:grid-cols-2">
          <input
            className="md:col-span-2 w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            placeholder="Item title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
          <textarea
            className="md:col-span-2 min-h-32 w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            placeholder="Describe appearance, identifiers, and where it was last seen."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
          />
          <select
            className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            value={category}
            onChange={(event) => setCategory(event.target.value as ItemCategory)}
          >
            {categories.map((currentCategory) => (
              <option key={currentCategory} value={currentCategory}>
                {currentCategory}
              </option>
            ))}
          </select>
          <input
            className="w-full rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-white placeholder:text-slate-500 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            placeholder="Location identifier"
            value={locationIdentifier}
            onChange={(event) => setLocationIdentifier(event.target.value)}
            required
          />
          <label className="md:col-span-2">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Item image</span>
            <input
              className="w-full rounded-2xl border border-dashed border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm text-zinc-400 transition-all duration-300 focus:bg-white/[0.05] focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              required
            />
          </label>
        </div>

        {imageUrl ? (
          <div className="overflow-hidden rounded-[1.75rem] border border-white/[0.06] bg-white/[0.03]">
            <img className="h-52 w-full object-cover" src={imageUrl} alt={imageName || "Uploaded item preview"} />
            <div className="flex items-center justify-between gap-4 border-t border-white/[0.06] px-4 py-3">
              <p className="text-sm text-zinc-300">Preview ready</p>
              <p className="max-w-[60%] truncate text-sm text-zinc-400">{imageName}</p>
            </div>
          </div>
        ) : null}

        <button
          className="rounded-full bg-gradient-to-r from-white/95 to-slate-200/95 px-5 py-3 font-semibold text-slate-950 transition-all duration-300 hover:from-white hover:to-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={saving}
        >
          {saving ? "Saving..." : `Publish ${status} record`}
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-rose-200">{error}</p> : null}

      {matches.length > 0 ? (
        <div className="mt-6 rounded-[1.75rem] border border-emerald-400/15 bg-emerald-400/8 p-4">
          <p className="font-display text-lg text-white">Possible matches detected</p>
          <div className="mt-3 space-y-3">
            {matches.map((match) => (
              <div key={match.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                <p className="font-medium text-white">{match.title}</p>
                <p className="mt-1 text-sm text-zinc-400">
                  Confidence {(match.aggregateScore * 100).toFixed(0)}% - {match.category} - {match.itemStatus}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
