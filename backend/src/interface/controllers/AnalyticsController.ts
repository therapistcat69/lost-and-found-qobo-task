import { createClient } from "@supabase/supabase-js";
import { Request, Response } from "express";
import { GetFoundItemCounterUseCase } from "../../application/use-cases/GetFoundItemCounterUseCase";
import { env } from "../../infrastructure/config/env";

type TrendPoint = {
  label: string;
  itemsReported: number;
  casesResolved: number;
};

type CategoryPoint = {
  name: string;
  count: number;
};

type ResolutionPoint = {
  name: string;
  value: number;
  color?: string;
};

export class AnalyticsController {
  private readonly supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  constructor(private readonly getFoundItemCounterUseCase: GetFoundItemCounterUseCase) {}

  getFoundCounter = async (_request: Request, response: Response): Promise<void> => {
    const counter = await this.getFoundItemCounterUseCase.execute();
    response.json(counter);
  };

  getSummary = async (_request: Request, response: Response): Promise<void> => {
    try {
      const trendStart = new Date();
      trendStart.setDate(trendStart.getDate() - 6);
      trendStart.setHours(0, 0, 0, 0);

      const { data: trendRows, error: trendError } = await this.supabase
        .from("items")
        .select("created_at, item_status")
        .gte("created_at", trendStart.toISOString())
        .order("created_at", { ascending: true });

      if (trendError) {
        throw new Error(trendError.message);
      }

      const trendMap = new Map<string, TrendPoint>();
      for (let offset = 0; offset < 7; offset += 1) {
        const date = new Date(trendStart);
        date.setDate(trendStart.getDate() + offset);
        const label = date.toLocaleDateString("en-US", { weekday: "short" });
        trendMap.set(label, {
          label,
          itemsReported: 0,
          casesResolved: 0
        });
      }

      (trendRows ?? []).forEach((row) => {
        const day = new Date(row.created_at).toLocaleDateString("en-US", { weekday: "short" });
        const bucket = trendMap.get(day);
        if (!bucket) {
          return;
        }

        bucket.itemsReported += 1;
        if (row.item_status === "resolved") {
          bucket.casesResolved += 1;
        }
      });

      const { data: categoryRows, error: categoryError } = await this.supabase
        .from("items")
        .select("category")
        .in("item_status", ["lost", "found"]);

      if (categoryError) {
        throw new Error(categoryError.message);
      }

      const categoryLabels: Record<string, string> = {
        electronics: "Electronics",
        documentation: "Documents",
        apparel: "Apparel",
        academic: "Books/Calculators"
      };

      const categoryCounts = new Map<string, number>();
      (categoryRows ?? []).forEach((row) => {
        const label = categoryLabels[row.category] ?? "Others";
        categoryCounts.set(label, (categoryCounts.get(label) ?? 0) + 1);
      });

      const categoryData: CategoryPoint[] = Array.from(categoryCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((left, right) => right.count - left.count);

      const { data: resolutionRows, error: resolutionError } = await this.supabase
        .from("items")
        .select("item_status");

      if (resolutionError) {
        throw new Error(resolutionError.message);
      }

      const totalItems = resolutionRows?.length ?? 0;
      const resolvedItems = resolutionRows?.filter((row) => row.item_status === "resolved").length ?? 0;
      const pendingItems = Math.max(totalItems - resolvedItems, 0);

      const resolutionData: ResolutionPoint[] = [
        { name: "Resolved", value: resolvedItems, color: "#34d399" },
        { name: "Pending", value: pendingItems, color: "#38bdf8" }
      ];

      response.json({
        trendData: Array.from(trendMap.values()),
        categoryData,
        resolutionData
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load analytics summary.";
      response.status(400).json({ message });
    }
  };
}
