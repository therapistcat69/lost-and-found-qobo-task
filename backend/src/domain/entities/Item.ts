import { DomainValidationError } from "../errors/DomainValidationError";

export type ItemCategory = "electronics" | "documentation" | "apparel" | "academic";
export type ItemStatus = "lost" | "found" | "resolved";

export interface ItemProps {
  id?: string;
  ownerUserId: string;
  title: string;
  description: string;
  category: ItemCategory;
  itemStatus: ItemStatus;
  locationIdentifier: string;
  imageUrl: string;
  createdAt?: Date;
  embedding?: number[] | null;
}

const ITEM_CATEGORIES: ItemCategory[] = ["electronics", "documentation", "apparel", "academic"];
const ITEM_STATUSES: ItemStatus[] = ["lost", "found", "resolved"];

export class Item {
  public readonly id?: string;
  public readonly ownerUserId: string;
  public readonly title: string;
  public readonly description: string;
  public readonly category: ItemCategory;
  public readonly itemStatus: ItemStatus;
  public readonly locationIdentifier: string;
  public readonly imageUrl: string;
  public readonly createdAt: Date;
  public readonly embedding: number[] | null;

  private constructor(props: ItemProps) {
    this.id = props.id;
    this.ownerUserId = props.ownerUserId;
    this.title = props.title.trim();
    this.description = props.description.trim();
    this.category = props.category;
    this.itemStatus = props.itemStatus;
    this.locationIdentifier = props.locationIdentifier.trim();
    this.imageUrl = props.imageUrl.trim();
    this.createdAt = props.createdAt ?? new Date();
    this.embedding = props.embedding ?? null;
  }

  static create(props: ItemProps): Item {
    if (!props.ownerUserId) {
      throw new DomainValidationError("Item owner is required.");
    }

    if (!props.title?.trim() || props.title.trim().length < 3) {
      throw new DomainValidationError("Item title must be at least 3 characters.");
    }

    if (!props.description?.trim() || props.description.trim().length < 10) {
      throw new DomainValidationError("Item description must be at least 10 characters.");
    }

    if (!ITEM_CATEGORIES.includes(props.category)) {
      throw new DomainValidationError("Item category is invalid.");
    }

    if (!ITEM_STATUSES.includes(props.itemStatus)) {
      throw new DomainValidationError("Item status is invalid.");
    }

    if (!props.locationIdentifier?.trim()) {
      throw new DomainValidationError("Location identifier is required.");
    }

    if (!props.imageUrl?.trim()) {
      throw new DomainValidationError("Item image is required.");
    }

    if (props.embedding && props.embedding.length !== 384) {
      throw new DomainValidationError("Embedding must contain 384 dimensions.");
    }

    return new Item(props);
  }
}
