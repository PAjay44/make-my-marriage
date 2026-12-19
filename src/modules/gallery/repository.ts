import { database } from "@/lib/mongodb";

export type Album = {
  _id: string;
  weddingId: string;
  eventId: string;
  name: string;
  createdBy: string;
  createdAt: Date;
};

export type Photo = {
  _id: string;
  weddingId: string;
  albumId: string;
  eventId: string;
  uploader: string;
  filename: string;
  contentType: string;
  size: number;
  state: "pending" | "processing" | "ready" | "failed";
  temporaryKey: string;
  originalKey?: string;
  thumbnailKey?: string;
  createdAt: Date;
  expiresAt: Date;
};

export const albums = () => database().collection<Album>("event_albums");
export const photos = () => database().collection<Photo>("event_photos");
