export type ActorRole = 'customer' | 'shop_staff' | 'shipper' | 'admin';

export interface Profile {
  clerkId: string;
  email?: string;
  firstName?: string | null;
  lastName?: string | null;
  role: ActorRole;
  preferences?: {
    categories: string[];
    tags: string[];
  };
}
