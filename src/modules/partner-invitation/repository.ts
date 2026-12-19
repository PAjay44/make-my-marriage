import { database } from "@/lib/mongodb";
export type PartnerInvite = {
  _id: string;
  digest: string;
  email: string;
  inviter: string;
  wedding: string;
  detail: string;
  expires: Date;
  sentAt: Date;
  status: "pending" | "joined";
  member?: string;
};
export const invitations = () =>
  database().collection<PartnerInvite>("partner_invitations");
