import { database } from "@/lib/mongodb";
import type { EventDetails } from "./schema";
export type Ceremony = EventDetails & {
  _id: string;
  weddingId: string;
  version: number;
  createdBy: string;
  manager?: { userId: string; name: string; email: string };
  invitation?: { email: string; name: string; digest: string; expires: Date };
};
export const ceremonies = () =>
  database().collection<Ceremony>("wedding_events");
