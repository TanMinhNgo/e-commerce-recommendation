export type ApplicationRole = "customer" | "shop_staff" | "shipper" | "admin";

export interface LocalProfile {
  _id: string;
  clerkId: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
  role: ApplicationRole;
  preferences: {
    categories: string[];
    tags: string[];
  };
  addresses: AccountAddress[];
  createdAt: string;
  updatedAt: string;
}

export interface CurrentProfile {
  userId: string;
  profile: LocalProfile | null;
}

export interface AccountAddress {
  _id: string;
  label: string;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export type AccountAddressInput = Omit<AccountAddress, "_id">;

export interface AccountPreferences {
  categories: string[];
  tags: string[];
}
