import { z } from "zod";
export const taskStatuses = ["To Do", "In Progress", "Completed"] as const;
export const priorities = ["High", "Medium", "Low"] as const;
export const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title.").max(200),
  description: z.string().trim().max(2000),
  due: z.union([z.literal(""), z.iso.datetime({ local: true, precision: -1 })]),
  priority: z.enum(priorities),
  operator: z.union([z.literal(""), z.uuid()]),
});
export const permissions = {
  guests: "Guest management",
  invites: "Sending guest invitations",
  rsvps: "Viewing RSVP responses",
  vendors: "Managing event-specific vendor services",
  payments: "Recording authorized payments",
  photos: "Photo album actions",
};
export const permissionSchema = z.enum(
  Object.keys(permissions) as [
    keyof typeof permissions,
    ...(keyof typeof permissions)[],
  ],
);
export type Permission = keyof typeof permissions;
export type TaskDetails = z.infer<typeof taskSchema>;
export type TaskView = TaskDetails & {
  id: string;
  eventId: string;
  status: (typeof taskStatuses)[number];
  version: number;
};
export type OperatorView = {
  id: string;
  eventId: string;
  email: string;
  name: string;
  active: boolean;
  permissions: Permission[];
};
export const operatorTokenPattern = /^[a-f0-9-]{36}\.[a-f0-9]{64}$/;
