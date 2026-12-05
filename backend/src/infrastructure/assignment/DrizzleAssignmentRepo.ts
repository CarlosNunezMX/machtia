import { and, eq, isNull } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { Assignment } from "@models/assignment";
import { assignmentTable, attachmentTable } from "@providers/database/schema";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { IAssignmentRepo } from "./IAssignmentRepo";
import { Attachment } from "@models/attachment";

type Row = typeof assignmentTable.$inferSelect;
type ARow = typeof attachmentTable.$inferSelect;
const toAttachment = (a: ARow) => new Attachment(a.uuid, a.ownerUuid, a.courseUuid, a.assignemntUuid, a.file, a.name, a.mime, a.createdAt);
const toDomain = (r: Row, attachments: Attachment[] = []) => new Assignment(r.uuid, r.courseUuid, r.title, r.body, r.createdAt, r.updatedAt, r.dueAt, attachments, r.lateSubmissions);

export class DrizzleAssignmentRepo extends DrizzleRepo implements IAssignmentRepo {
  private async withAttachments(rows: Row[]): Promise<Assignment[]> {
    if (!rows.length) return [];
    const ids = rows.map(r => r.uuid);
    // Assignment attachments are teacher uploads; submissions are stored on the attachment too.
    const atts = await this.client.select().from(attachmentTable).where(isNull(attachmentTable.submissionUuid));
    const byA = new Map<string, Attachment[]>();
    for (const a of atts) { if (!ids.includes(a.assignemntUuid)) continue; const arr = byA.get(a.assignemntUuid) ?? []; arr.push(toAttachment(a)); byA.set(a.assignemntUuid, arr); }
    return rows.map(r => toDomain(r, byA.get(r.uuid) ?? []));
  }

  async create(body: Assignment): Promise<Assignment> {
    const [row] = await this.client.insert(assignmentTable).values({
      uuid: body.uuid, courseUuid: body.courseUuid, title: body.title, body: body.body, dueAt: body.dueAt, lateSubmissions: body.lateSubmissionsAllowed,
    }).returning();
    if (!row) throw new Error("Failed to create assignment");
    return toDomain(row, body.attachments ?? []);
  }
  async update(uuid: string, body: Partial<Omit<Assignment, "uuid" | "createdAt" | "updatedAt" | "attachments">>): Promise<Assignment> {
    const values: any = {};
    if (body.courseUuid !== undefined) values.courseUuid = body.courseUuid;
    if (body.title !== undefined) values.title = body.title;
    if (body.body !== undefined) values.body = body.body;
    if (body.dueAt !== undefined) values.dueAt = body.dueAt;
    if (body.lateSubmissionsAllowed !== undefined) values.lateSubmissions = body.lateSubmissionsAllowed;
    const [row] = await this.client.update(assignmentTable).set(values).where(eq(assignmentTable.uuid, uuid)).returning();
    if (!row) throw new NotFoundError();
    const atts = await this.client.select().from(attachmentTable)
      .where(and(eq(attachmentTable.assignemntUuid, uuid), isNull(attachmentTable.submissionUuid)));
    return toDomain(row, atts.map(toAttachment));
  }
  async delete(uuid: string): Promise<void> { await this.client.delete(assignmentTable).where(eq(assignmentTable.uuid, uuid)); }
  async get(uuid: string): Promise<Assignment> {
    const [row] = await this.client.select().from(assignmentTable).where(eq(assignmentTable.uuid, uuid)).limit(1);
    if (!row) throw new NotFoundError();
    const atts = await this.client.select().from(attachmentTable)
      .where(and(eq(attachmentTable.assignemntUuid, uuid), isNull(attachmentTable.submissionUuid)));
    return toDomain(row, atts.map(toAttachment));
  }
  async getByCourse(courseUuid: string): Promise<Assignment[]> {
    const rows = await this.client.select().from(assignmentTable).where(eq(assignmentTable.courseUuid, courseUuid));
    return this.withAttachments(rows);
  }
  async getAll(): Promise<Assignment[]> {
    const rows = await this.client.select().from(assignmentTable);
    return this.withAttachments(rows);
  }
}
