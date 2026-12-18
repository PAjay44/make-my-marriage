import { database } from "@/lib/mongodb";
import type { Booking, VendorDetails } from "./schema";

export type Vendor = VendorDetails & {
  _id: string;
  weddingId: string;
  placeId?: string;
  archived: boolean;
  version: number;
  bookings: Booking[];
};
export const vendors = () => database().collection<Vendor>("wedding_vendors");
let indexes: Promise<unknown> | undefined;
export function prepareVendors() {
  return (indexes ??= vendors()
    .createIndex({ weddingId: 1, archived: 1 })
    .catch((e) => {
      indexes = undefined;
      throw e;
    }));
}
