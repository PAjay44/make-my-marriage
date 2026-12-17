export const responses = ["Attending", "Maybe", "Not Attending"] as const;
export type ResponseChoice = (typeof responses)[number];
export type Delivery = "Not Sent" | "Sending" | "Sent" | "Failed";
export type GuestEvent = {
  id: string;
  name: string;
  date: string;
  start: string;
  venue: string;
  city: string;
  deadline?: string;
};
export type GuestCeremonyView = {
  eventId: string;
  delivery: Delivery;
  invited: boolean;
  sentAt?: string;
  response?: ResponseChoice;
  note?: string;
};
export type GuestView = {
  id: string;
  name: string;
  email: string;
  phone: string;
  ceremonies: GuestCeremonyView[];
};
export type GuestOperator = {
  id: string;
  name: string;
  email: string;
  canInvite: boolean;
};
export type GuestBoard = {
  role: "admin" | "manager" | "operator";
  events: GuestEvent[];
  guests: GuestView[];
  canAdd: boolean;
  canSend: boolean;
  canReadResponses: boolean;
  operators: Record<string, GuestOperator[]>;
};
