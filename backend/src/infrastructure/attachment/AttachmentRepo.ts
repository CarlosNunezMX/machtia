import { eq } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { Attachment } from "@models/attachment";
import { attachmentTable } from "@providers/database/schema";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { IAttachmentRepo } from "./IAttachmentRepo";

type Row = typeof attachmentTable.$inferSelect;
const toDomain = (a: Row) => new Attachment(a.uuid, a.ownerUuid, a.courseUuid, a.assignemntUuid, a.file, a.name, a.mime, a.createdAt, a.submissionUuid);

export class AttachmentRepo extends DrizzleRepo implements IAttachmentRepo {
  async create(body: Omit<Attachment, "createdAt">): Promise<Attachment> {
    const [attachment] = await this.client.insert(attachmentTable).values({
      uuid: body.uuid, file: body.file, mime: body.mime, name: body.name, ownerUuid: body.ownerUuid,
      assignemntUuid: body.assignmentUuid, courseUuid: body.courseUuid, submissionUuid: body.submissionUuid ?? null,
    }).returning();
    if (!attachment) throw new Error("Failed to create attachment");
    return toDomain(attachment);
  }
  async delete(uuid: string): Promise<void> {
    await this.client.delete(attachmentTable).where(eq(attachmentTable.uuid, uuid));
  }
  async get(targetUuid: string): Promise<Attachment> {
    const [attachment] = await this.client.select().from(attachmentTable).where(eq(attachmentTable.uuid, targetUuid)).limit(1);
    if (!attachment) throw new NotFoundError();
    return toDomain(attachment);
  }
  async getByAssignment(assignmentUuid: string): Promise<Attachment[]> {
    const rows = await this.client.select().from(attachmentTable).where(eq(attachmentTable.assignemntUuid, assignmentUuid));
    return rows.filter(r => !r.submissionUuid).map(toDomain);
  }
  async getBySubmission(submissionUuid: string): Promise<Attachment[]> {
    const rows = await this.client.select().from(attachmentTable).where(eq(attachmentTable.submissionUuid, submissionUuid));
    return rows.map(toDomain);
  }
}
