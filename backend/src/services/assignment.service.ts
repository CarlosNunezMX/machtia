import Logger from "@logging";
import ForbiddenError from "@errors/Forbidden";
import NotFoundError from "@errors/NotFound";
import { Assignment } from "@models/assignment";
import { User } from "@models/user";
import { IAssignmentRepo } from "@infrastructure/assignment/IAssignmentRepo";
import { ICourseRepo } from "@infrastructure/course/ICourseRepo";
import { IAttachmentRepo } from "@infrastructure/attachment/IAttachmentRepo";
import Bucket from "@bucket";

export class AssignmentService {
  private logger = Logger.as("AssignmentService");
  constructor(
    private assignmentRepo: IAssignmentRepo,
    private courseRepo: ICourseRepo,
    private attachmentRepo: IAttachmentRepo,
  ) {}

  private async assertCanManageCourse(user: User, courseUuid: string) {
    const course = await this.courseRepo.get(courseUuid);
    if (user.type !== "Admin" && course.ownerUuid !== user.uuid) throw new ForbiddenError();
    return course;
  }

  async create(user: User, body: Omit<Assignment, "uuid" | "createdAt" | "updatedAt" | "attachments"> & { attachments?: never }): Promise<Assignment> {
    await this.assertCanManageCourse(user, body.courseUuid);
    if (body.dueAt && new Date(body.dueAt) < new Date()) throw new Error("Due date cannot be in the past");
    const now = new Date();
    const assignment = new Assignment(crypto.randomUUID(), body.courseUuid, body.title, body.body, now, now, body.dueAt ?? null, [], body.lateSubmissionsAllowed ?? false);
    const created = await this.assignmentRepo.create(assignment);
    this.logger.log(`Assignment created: ${created.uuid}`);
    return created;
  }

  async update(user: User, uuid: string, body: Partial<Omit<Assignment, "uuid" | "createdAt" | "updatedAt" | "attachments">>): Promise<Assignment> {
    const existing = await this.assignmentRepo.get(uuid);
    await this.assertCanManageCourse(user, existing.courseUuid);
    if (body.courseUuid && body.courseUuid !== existing.courseUuid) throw new ForbiddenError("Cannot move assignment to another course");
    const updated = await this.assignmentRepo.update(uuid, body);
    this.logger.log(`Assignment updated: ${uuid}`);
    return updated;
  }

  async delete(user: User, uuid: string): Promise<void> {
    const assignment = await this.assignmentRepo.get(uuid);
    await this.assertCanManageCourse(user, assignment.courseUuid);
    for (const att of assignment.attachments) {
      try { await Bucket.delete(att.file); } catch {}
      await this.attachmentRepo.delete(att.uuid);
    }
    await this.assignmentRepo.delete(uuid);
    this.logger.log(`Assignment deleted: ${uuid}`);
  }

  async get(user: User, uuid: string): Promise<Assignment> {
    const assignment = await this.assignmentRepo.get(uuid);
    if (user.type === "Admin") return assignment;
    const course = await this.courseRepo.get(assignment.courseUuid);
    if (user.type === "Teacher" && course.ownerUuid !== user.uuid) throw new ForbiddenError();
    if (user.type === "Student") {
      const enrolled = await this.courseRepo.getByUser(user.uuid);
      if (!enrolled.find(c => c.uuid === course.uuid)) throw new ForbiddenError();
    }
    return assignment;
  }

  async getByCourse(user: User, courseUuid: string): Promise<Assignment[]> {
    const course = await this.courseRepo.get(courseUuid);
    if (user.type === "Admin") return this.assignmentRepo.getByCourse(courseUuid);
    if (user.type === "Teacher") {
      if (course.ownerUuid !== user.uuid) throw new ForbiddenError();
      return this.assignmentRepo.getByCourse(courseUuid);
    }
    const enrolled = await this.courseRepo.getByUser(user.uuid);
    if (!enrolled.find(c => c.uuid === courseUuid)) throw new ForbiddenError();
    return this.assignmentRepo.getByCourse(courseUuid);
  }

  async getUnsubmitted(user: User): Promise<Assignment[]> {
    if (user.type !== "Student") throw new ForbiddenError("Only students can use this operation");
    const courses = await this.courseRepo.getByUser(user.uuid);
    const all: Assignment[] = [];
    for (const c of courses) all.push(...await this.assignmentRepo.getByCourse(c.uuid));
    return all;
  }
}
