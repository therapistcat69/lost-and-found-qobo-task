import { Request, Response } from "express";
import { CreateItemUseCase } from "../../application/use-cases/CreateItemUseCase";
import { ListItemsUseCase } from "../../application/use-cases/ListItemsUseCase";
import { DomainValidationError } from "../../domain/errors/DomainValidationError";
import { ItemCategory, ItemStatus } from "../../domain/entities/Item";

interface ListItemsQuery {
  status?: ItemStatus | "all";
  category?: ItemCategory | "all";
  location?: string | "all";
  timeframe?: "all" | "24h" | "week" | "month";
}

function readQueryValue(value: unknown): string {
  if (Array.isArray(value)) {
    return typeof value[0] === "string" ? value[0].trim() : "";
  }

  return typeof value === "string" ? value.trim() : "";
}

function normalizeStatus(value: string): ItemStatus | "all" {
  if (value === "lost" || value === "found" || value === "resolved") {
    return value;
  }

  return "all";
}

function normalizeCategory(value: string): ItemCategory | "all" {
  if (value === "electronics" || value === "documentation" || value === "apparel" || value === "academic") {
    return value;
  }

  return "all";
}

function normalizeTimeframe(value: string): "all" | "24h" | "week" | "month" {
  if (value === "24h" || value === "week" || value === "month") {
    return value;
  }

  return "all";
}

export class ItemsController {
  constructor(
    private readonly listItemsUseCase: ListItemsUseCase,
    private readonly createItemUseCase: CreateItemUseCase
  ) {}

  listLostItems = async (_request: Request, response: Response): Promise<void> => {
    const items = await this.listItemsUseCase.execute({ status: "lost" });
    response.json({ items });
  };

  listFoundItems = async (_request: Request, response: Response): Promise<void> => {
    const items = await this.listItemsUseCase.execute({ status: "found" });
    response.json({ items });
  };

  listItems = async (request: Request, response: Response): Promise<void> => {
    const filters: ListItemsQuery = {
      status: normalizeStatus(readQueryValue(request.query.status)),
      category: normalizeCategory(readQueryValue(request.query.category)),
      location: readQueryValue(request.query.location) || "all",
      timeframe: normalizeTimeframe(readQueryValue(request.query.timeframe))
    };

    const items = await this.listItemsUseCase.execute(filters);
    response.json({ items });
  };

  createLostItem = async (request: Request, response: Response): Promise<void> => {
    await this.createItem("lost", request, response);
  };

  createFoundItem = async (request: Request, response: Response): Promise<void> => {
    await this.createItem("found", request, response);
  };

  private async createItem(
    status: "lost" | "found",
    request: Request,
    response: Response
  ): Promise<void> {
    try {
      const payload = await this.createItemUseCase.execute({
        ownerUserId: request.authenticatedUserId as string,
        title: request.body.title,
        description: request.body.description,
        category: request.body.category,
        itemStatus: status,
        locationIdentifier: request.body.locationIdentifier,
        imageUrl: request.body.imageUrl,
        embedding: request.body.embedding
      });

      response.status(201).json(payload);
    } catch (error) {
      if (error instanceof DomainValidationError) {
        response.status(400).json({ message: error.message });
        return;
      }

      throw error;
    }
  }
}
