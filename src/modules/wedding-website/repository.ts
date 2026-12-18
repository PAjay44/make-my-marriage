import { database } from "@/lib/mongodb";
import type { Website } from "./schema";

export const websites = () =>
  database().collection<Website>("wedding_websites");
