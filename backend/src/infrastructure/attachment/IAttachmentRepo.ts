import { Attachment } from "@models/attachment";

export interface IAttachmentRepo {
  create(body: Omit<Attachment, "createdAt">): Promise<Attachment>;
  delete(uuid: string): Promise<void>;
  get(uuid: string): Promise<Attachment>;
  getByAssignment(assignmentUuid: string): Promise<Attachment[]>;
  getBySubmission(submissionUuid: string): Promise<Attachment[]>;
}
