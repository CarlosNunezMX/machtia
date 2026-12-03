import { eq } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { Attachment } from "@models/attachment";
import { attachmentTable } from "@providers/database/schema";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { IAttachmentRepo } from "./IAttachmentRepo";

type AttachmentRow = typeof attachmentTable.$inferSelect;

function toDomain(row: AttachmentRow): Attachment {
  return new Attachment(
    row.uuid,
    row.ownerUuid,
    row.courseUuid,
    row.assignemntUuid,
    row.file,
    row.name,
    row.mime,
    row.createdAt,
  );
}

export class DrizzleAttachmentRepo
  extends DrizzleRepo
  implements IAttachmentRepo
{
  async create(body: Attachment): Promise<Attachment> {
    const [attachment] = await this.client
      .insert(attachmentTable)
      .values({
        uuid: body.uuid,
        file: body.file,
        mime: body.mime,
        name: body.name,
        ownerUuid: body.ownerUuid,
        assignemntUuid: body.assignmentUuid,
        courseUuid: body.courseUuid,
      })
      .returning();

    if (!attachment) throw new Error("Failed to create attachment");
    return toDomain(attachment);
  }

  async delete(uuid: string): Promise<void> {
    await this.client
      .delete(attachmentTable)
      .where(eq(attachmentTable.uuid, uuid));
  }

  async get(uuid: string): Promise<Attachment> {
    const [attachment] = await this.client
      .select()
      .from(attachmentTable)
      .where(eq(attachmentTable.uuid, uuid))
      .limit(1);

    if (!attachment) throw new NotFoundError();
    return toDomain(attachment);
  }
}
