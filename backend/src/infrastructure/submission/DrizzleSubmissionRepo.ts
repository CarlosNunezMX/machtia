import { and, eq } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { Submission } from "@models/submission";
import { Attachment } from "@models/attachment";
import { attachmentTable, submissionTable } from "@providers/database/schema";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { ISubmissionRepo } from "./ISubmissionRepo";

type Row = typeof submissionTable.$inferSelect;
type ARow = typeof attachmentTable.$inferSelect;
const toAttachment = (a: ARow) => new Attachment(a.uuid, a.ownerUuid, a.courseUuid, a.assignemntUuid, a.file, a.name, a.mime, a.createdAt, a.submissionUuid);
const toDomain = (r: Row, attachments: Attachment[] = []) => new Submission(r.uuid, r.ownerUuid, r.courseUuid, r.assignmentUuid, r.createdAt, r.updatedAt, attachments, r.grade);

export class DrizzleSubmissionRepo extends DrizzleRepo implements ISubmissionRepo {
  private async withAttachments(rows: Row[]): Promise<Submission[]> {
    if (!rows.length) return [];
    const ids = rows.map(r => r.uuid);
    const atts = await this.client.select().from(attachmentTable);
    const byS = new Map<string, Attachment[]>();
    for (const a of atts) { if (!a.submissionUuid || !ids.includes(a.submissionUuid)) continue; const arr = byS.get(a.submissionUuid) ?? []; arr.push(toAttachment(a)); byS.set(a.submissionUuid, arr); }
    return rows.map(r => toDomain(r, byS.get(r.uuid) ?? []));
  }
  async create(body: Submission): Promise<Submission> {
    const [row] = await this.client.insert(submissionTable).values({
      uuid: body.uuid, ownerUuid: body.ownerUuid, courseUuid: body.courseUuid, assignmentUuid: body.assignmentUuid, grade: body.grade ?? null,
    }).returning();
    if (!row) throw new Error("Failed to create submission");
    return toDomain(row, body.attachments ?? []);
  }
  async delete(uuid: string): Promise<void> { await this.client.delete(submissionTable).where(eq(submissionTable.uuid, uuid)); }
  async update(uuid: string, body: Partial<Omit<Submission, "uuid" | "createdAt" | "updatedAt" | "attachments">>): Promise<Submission> {
    const values: any = {};
    if (body.ownerUuid !== undefined) values.ownerUuid = body.ownerUuid;
    if (body.courseUuid !== undefined) values.courseUuid = body.courseUuid;
    if (body.assignmentUuid !== undefined) values.assignmentUuid = body.assignmentUuid;
    if (body.grade !== undefined) values.grade = body.grade;
    const [row] = await this.client.update(submissionTable).set(values).where(eq(submissionTable.uuid, uuid)).returning();
    if (!row) throw new NotFoundError();
    const atts = await this.client.select().from(attachmentTable).where(eq(attachmentTable.submissionUuid, uuid));
    return toDomain(row, atts.map(toAttachment));
  }
  async get(uuid: string): Promise<Submission> {
    const [row] = await this.client.select().from(submissionTable).where(eq(submissionTable.uuid, uuid)).limit(1);
    if (!row) throw new NotFoundError();
    const atts = await this.client.select().from(attachmentTable).where(eq(attachmentTable.submissionUuid, uuid));
    return toDomain(row, atts.map(toAttachment));
  }
  async getByCourse(courseUuid: string): Promise<Submission[]> { return this.withAttachments(await this.client.select().from(submissionTable).where(eq(submissionTable.courseUuid, courseUuid))); }
  async getByAssignment(assignmentUuid: string): Promise<Submission[]> { return this.withAttachments(await this.client.select().from(submissionTable).where(eq(submissionTable.assignmentUuid, assignmentUuid))); }
  async getByUser(userUuid: string): Promise<Submission[]> { return this.withAttachments(await this.client.select().from(submissionTable).where(eq(submissionTable.ownerUuid, userUuid))); }
  async getAll(): Promise<Submission[]> { return this.withAttachments(await this.client.select().from(submissionTable)); }
  async getByAssignmentAndOwner(assignmentUuid: string, ownerUuid: string): Promise<Submission | null> {
    const [row] = await this.client.select().from(submissionTable).where(and(eq(submissionTable.assignmentUuid, assignmentUuid), eq(submissionTable.ownerUuid, ownerUuid))).limit(1);
    if (!row) return null;
    const atts = await this.client.select().from(attachmentTable).where(eq(attachmentTable.submissionUuid, row.uuid));
    return toDomain(row, atts.map(toAttachment));
  }
}
