import { DomainValidationError } from "../errors/DomainValidationError";

export type ClaimStatus = "pending" | "approved" | "rejected";

export interface ClaimProps {
  id?: string;
  itemId: string;
  userId: string;
  status: ClaimStatus;
  createdAt?: Date;
}

const CLAIM_STATUSES: ClaimStatus[] = ["pending", "approved", "rejected"];

export class Claim {
  public readonly id?: string;
  public readonly itemId: string;
  public readonly userId: string;
  public readonly status: ClaimStatus;
  public readonly createdAt: Date;

  private constructor(props: ClaimProps) {
    this.id = props.id;
    this.itemId = props.itemId;
    this.userId = props.userId;
    this.status = props.status;
    this.createdAt = props.createdAt ?? new Date();
  }

  static create(props: ClaimProps): Claim {
    if (!props.itemId) {
      throw new DomainValidationError("Claim item identifier is required.");
    }

    if (!props.userId) {
      throw new DomainValidationError("Claim user identifier is required.");
    }

    if (!CLAIM_STATUSES.includes(props.status)) {
      throw new DomainValidationError("Claim status is invalid.");
    }

    return new Claim(props);
  }
}

