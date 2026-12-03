import { eq } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { Assignment } from "@models/assignment";
import { Attachment } from "@models/attachment";
import { assignmentTable, attachmentTable } from "@providers/database/schema";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { IAssignmentRepo } from "./IAssignmentRepo";

type AssignmentRow = typeof assignmentTable.$inferSelect;
type AttachmentRow = typeof attachmentTable.$inferSelect;

function toAttachment(row: AttachmentRow): Attachment {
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

function toDomain(row: AssignmentRow, attachments: AttachmentRow[] = []): Assignment {
  return new Assignment(
    row.uuid,
    row.courseUuid,
    row.title,
    row.body,
    row.createdAt,
    row.updatedAt,
    row.dueAt ?? row.createdAt,
    attachments.map(toAttachment),
    row.lateSubmissions,
  );
}

export class DrizzleAssignmentRepo
  extends DrizzleRepo
  implements IAssignmentRepo
{
  async create(body: Assignment): Promise<Assignment> {
    const [assignment] = await this.client
      .insert(assignmentTable)
      .values({
        uuid: body.uuid,
        courseUuid: body.courseUuid,
        title: body.title,
        body: body.body,
        dueAt: body.dueAt,
        lateSubmissions: body.lateSubmissionsAllowed,
        createdAt: body.createdAt,
        updatedAt: body.updatedAt,
      })
      .returning();

    if (!assignment) throw new Error("Failed to create assignment");
    return toDomain(assignment, []);
  }

  async update(uuid: string, body: Partial<Assignment>): Promise<Assignment> {
    const values: Partial<typeof assignmentTable.$inferInsert> = {};
    if (body.courseUuid !== undefined) values.courseUuid = body.courseUuid;
    if (body.title !== undefined) values.title = body.title;
    if (body.body !== undefined) values.body = body.body;
    if (body.dueAt !== undefined) values.dueAt = body.dueAt;
    if (body.lateSubmissionsAllowed !== undefined)
      values.lateSubmissions = body.lateSubmissionsAllowed;

    const [assignment] = await this.client
      .update(assignmentTable)
      .set(values)
      .where(eq(assignmentTable.uuid, uuid))
      .returning();

    if (!assignment) throw new NotFoundError();

    const attachments = await this.client
      .select()
      .from(attachmentTable)
      .where(eq(attachmentTable.assignemntUuid, uuid));

    return toDomain(assignment, attachments);
  }

  async delete(uuid: string): Promise<void> {
    await this.client
      .delete(assignmentTable)
      .where(eq(assignmentTable.uuid, uuid));
  }

  async get(uuid: string): Promise<Assignment> {
    const [assignment] = await this.client
      .select()
      .from(assignmentTable)
      .where(eq(assignmentTable.uuid, uuid))
      .limit(1);

    if (!assignment) throw new NotFoundError();

    const attachments = await this.client
      .select()
      .from(attachmentTable)
      .where(eq(attachmentTable.assignemntUuid, uuid));

    return toDomain(assignment, attachments);
  }

  async getByCourse(courseUuid: string): Promise<Assignment[]> {
    const assignments = await this.client
      .select()
      .from(assignmentTable)
      .where(eq(assignmentTable.courseUuid, courseUuid));

    if (assignments.length === 0) return [];

    const rows = await Promise.all(
      assignments.map(async (assignment) => {
        const attachments = await this.client
          .select()
          .from(attachmentTable)
          .where(eq(attachmentTable.assignemntUuid, assignment.uuid));
        return toDomain(assignment, attachments);
      }),
    );

    return rows;
  }
}
