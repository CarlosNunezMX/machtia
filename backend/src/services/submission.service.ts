import Logger from "@logging";
import ForbiddenError from "@errors/Forbidden";
import { Submission } from "@models/submission";
import { User } from "@models/user";
import { Attachment } from "@models/attachment";
import { ISubmissionRepo } from "@infrastructure/submission/ISubmissionRepo";
import { IAssignmentRepo } from "@infrastructure/assignment/IAssignmentRepo";
import { IAttachmentRepo } from "@infrastructure/attachment/IAttachmentRepo";
import { ICourseRepo } from "@infrastructure/course/ICourseRepo";
import Bucket from "@bucket";

export class SubmissionService {
  private logger = Logger.as("SubmissionService");
  constructor(
    private submissionRepo: ISubmissionRepo,
    private assignmentRepo: IAssignmentRepo,
    private attachmentRepo: IAttachmentRepo,
    private courseRepo: ICourseRepo,
  ) {}

  private async assertCanAccessAssignment(user: User, assignmentUuid: string) {
    const assignment = await this.assignmentRepo.get(assignmentUuid);
    const course = await this.courseRepo.get(assignment.courseUuid);
    if (user.type === "Admin") return { assignment, course };
    if (user.type === "Teacher") {
      if (course.ownerUuid !== user.uuid) throw new ForbiddenError();
      return { assignment, course };
    }
    const enrolled = await this.courseRepo.getByUser(user.uuid);
    if (!enrolled.find(c => c.uuid === course.uuid)) throw new ForbiddenError();
    return { assignment, course };
  }

  async create(user: User, body: { assignmentUuid: string; courseUuid?: string }): Promise<Submission> {
    const { assignment } = await this.assertCanAccessAssignment(user, body.assignmentUuid);
    if (user.type !== "Student" && user.type !== "Admin") throw new ForbiddenError("Only students can submit");
    const existing = await this.submissionRepo.getByAssignmentAndOwner(body.assignmentUuid, user.uuid);
    if (existing) return existing;
    const now = new Date();
    if (assignment.dueAt && now > assignment.dueAt && !assignment.lateSubmissionsAllowed) throw new ForbiddenError("Late submissions not allowed");
    const sub = new Submission(crypto.randomUUID(), user.uuid, assignment.courseUuid, assignment.uuid, now, now, [], null);
    return this.submissionRepo.create(sub);
  }

  async createFile(user: User, submissionUuid: string, file: File): Promise<Submission> {
    const submission = await this.submissionRepo.get(submissionUuid);
    if (user.type !== "Admin" && submission.ownerUuid !== user.uuid) throw new ForbiddenError();
    const path = `submissions/${submission.assignmentUuid}/${submission.uuid}/${crypto.randomUUID()}-${file.name}`;
    await Bucket.write(path, new Uint8Array(await file.arrayBuffer()));
    const att = new Attachment(crypto.randomUUID(), user.uuid, submission.courseUuid, submission.assignmentUuid, path, file.name, file.type || "application/octet-stream", undefined, submission.uuid);
    await this.attachmentRepo.create(att);
    return this.submissionRepo.get(submissionUuid);
  }

  async update(user: User, uuid: string, body: Partial<Pick<Submission, "grade">>): Promise<Submission> {
    const submission = await this.submissionRepo.get(uuid);
    const course = await this.courseRepo.get(submission.courseUuid);
    if (user.type !== "Admin" && course.ownerUuid !== user.uuid) throw new ForbiddenError("Only teachers/admins can grade");
    return this.submissionRepo.update(uuid, { grade: body.grade ?? null });
  }

  async delete(user: User, uuid: string): Promise<void> {
    const submission = await this.submissionRepo.get(uuid);
    if (user.type !== "Admin" && submission.ownerUuid !== user.uuid) throw new ForbiddenError();
    for (const att of submission.attachments) { try { await Bucket.delete(att.file); } catch {} await this.attachmentRepo.delete(att.uuid); }
    await this.submissionRepo.delete(uuid);
  }

  async deleteFile(user: User, fileUuid: string): Promise<void> {
    const att = await this.attachmentRepo.get(fileUuid);
    if (user.type !== "Admin" && att.ownerUuid !== user.uuid) throw new ForbiddenError();
    try { await Bucket.delete(att.file); } catch {}
    await this.attachmentRepo.delete(fileUuid);
  }

  async get(user: User, uuid: string): Promise<Submission> {
    const sub = await this.submissionRepo.get(uuid);
    if (user.type === "Admin" || sub.ownerUuid === user.uuid) return sub;
    const course = await this.courseRepo.get(sub.courseUuid);
    if (user.type === "Teacher" && course.ownerUuid === user.uuid) return sub;
    throw new ForbiddenError();
  }

  async getByCourse(user: User, courseUuid: string): Promise<Submission[]> {
    const course = await this.courseRepo.get(courseUuid);
    if (user.type === "Admin" || (user.type === "Teacher" && course.ownerUuid === user.uuid)) return this.submissionRepo.getByCourse(courseUuid);
    if (user.type === "Student") return (await this.submissionRepo.getByCourse(courseUuid)).filter(s => s.ownerUuid === user.uuid);
    throw new ForbiddenError();
  }

  async getByAssignment(user: User, assignmentUuid: string): Promise<Submission[]> {
    const { course } = await this.assertCanAccessAssignment(user, assignmentUuid);
    const subs = await this.submissionRepo.getByAssignment(assignmentUuid);
    if (user.type === "Student") return subs.filter(s => s.ownerUuid === user.uuid);
    if (user.type === "Teacher" && course.ownerUuid !== user.uuid) throw new ForbiddenError();
    return subs;
  }

  async getByUser(user: User, userUuid: string): Promise<Submission[]> {
    if (user.type !== "Admin" && user.uuid !== userUuid) throw new ForbiddenError();
    return this.submissionRepo.getByUser(userUuid);
  }

  async getAll(user: User): Promise<Submission[]> {
    if (user.type === "Admin") return this.submissionRepo.getAll();
    if (user.type === "Teacher") {
      const courses = await this.courseRepo.getByOwner(user.uuid);
      const out: Submission[] = [];
      for (const c of courses) out.push(...await this.submissionRepo.getByCourse(c.uuid));
      return out;
    }
    return this.submissionRepo.getByUser(user.uuid);
  }
}
