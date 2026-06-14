import { DomainValidationError } from "../errors/DomainValidationError";

export type ContactPreference = "email" | "phone" | "in_app";

export interface UserProps {
  id: string;
  studentId: string;
  campusLocation: string;
  contactPreference: ContactPreference;
}

const CONTACT_PREFERENCES: ContactPreference[] = ["email", "phone", "in_app"];

export class User {
  public readonly id: string;
  public readonly studentId: string;
  public readonly campusLocation: string;
  public readonly contactPreference: ContactPreference;

  private constructor(props: UserProps) {
    this.id = props.id;
    this.studentId = props.studentId.trim();
    this.campusLocation = props.campusLocation.trim();
    this.contactPreference = props.contactPreference;
  }

  static create(props: UserProps): User {
    if (!props.id) {
      throw new DomainValidationError("User identifier is required.");
    }

    if (!props.studentId?.trim()) {
      throw new DomainValidationError("Student identifier is required.");
    }

    if (!props.campusLocation?.trim()) {
      throw new DomainValidationError("Campus location is required.");
    }

    if (!CONTACT_PREFERENCES.includes(props.contactPreference)) {
      throw new DomainValidationError("Contact preference is invalid.");
    }

    return new User(props);
  }
}

