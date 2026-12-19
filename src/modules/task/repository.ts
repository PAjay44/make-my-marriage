import { database } from "@/lib/mongodb";
import type { TaskView, Permission } from "./schema";
export type TaskRecord = Omit<TaskView, "id"> & {
  _id: string;
  creationKey?: string;
};
export type OperatorRecord = {
  _id: string;
  eventId: string;
  email: string;
  name: string;
  permissions: Permission[];
  digest?: string;
  expires?: Date;
  userId?: string;
  assignmentRevision?: number;
};
export const tasks = () => database().collection<TaskRecord>("event_tasks");
export const operators = () =>
  database().collection<OperatorRecord>("event_operators");
