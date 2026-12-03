import { Submission } from "@models/submission";

export interface ISubmissionRepo {
  create(body: Submission): Promise<Submission>;
  delete(uuid: string): Promise<void>;
  update(uuid: string, body: Partial<Omit<Submission, "uuid" | "createdAt" | "updatedAt" | "attachments">>): Promise<Submission>;
  get(uuid: string): Promise<Submission>;
  getByCourse(courseUuid: string): Promise<Submission[]>;
  getByAssignment(assignmentUuid: string): Promise<Submission[]>;
  getByUser(userUuid: string): Promise<Submission[]>;
  getAll(): Promise<Submission[]>;
  getByAssignmentAndOwner(assignmentUuid: string, ownerUuid: string): Promise<Submission | null>;
}
