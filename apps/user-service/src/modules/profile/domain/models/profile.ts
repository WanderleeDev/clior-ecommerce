export interface Profile {
  userId: string;
  name: string;
  petType: string | null;
  createdAt: Date;
  updatedAt: Date;
}