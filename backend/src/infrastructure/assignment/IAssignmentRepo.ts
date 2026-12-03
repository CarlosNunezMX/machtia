import { Assignment } from "@models/assignment";

export interface IAssignmentRepo {
  create(body: Assignment): Promise<Assignment>;
  update(uuid: string, body: Partial<Omit<Assignment, "uuid" | "createdAt" | "updatedAt" | "attachments">>): Promise<Assignment>;
  delete(uuid: string): Promise<void>;
  get(uuid: string): Promise<Assignment>;
  getByCourse(courseUuid: string): Promise<Assignment[]>;
  getAll(): Promise<Assignment[]>;
}
