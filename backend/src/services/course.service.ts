import Logger from "@logging";
import { Course } from "@models/course";
import { CourseSchedule } from "@models/courseSchedule";
import { CourseEnrollment } from "@models/courseEnrollment";
import { User } from "@models/user";
import NotFoundError from "@errors/NotFound";
import ForbiddenError from "@errors/Forbidden";
import { ICourseRepo } from "@infrastructure/course/ICourseRepo";
import { ICScheduleRepo } from "@infrastructure/course/ICourseScheduleRepo";
import { ICourseEnrollmentRepo } from "@infrastructure/course/ICourseEnrollmentRepo";
import { IUserRepo } from "@infrastructure/user/IUserRepo";

export class CourseService {
  private logger = Logger.as("CourseService");
  constructor(
    private courseRepo: ICourseRepo,
    private scheduleRepo: ICScheduleRepo,
    private enrollmentRepo: ICourseEnrollmentRepo,
    private userRepo: IUserRepo,
  ) {}

  private canManage(user: User, course: Course) {
    return user.type === "Admin" || course.ownerUuid === user.uuid;
  }

  async create(user: User, body: Omit<Course, "uuid">): Promise<Course> {
    if (user.type === "Student") throw new ForbiddenError();
    const course = new Course(crypto.randomUUID(), body.ownerUuid || user.uuid, body.name, body.description,
      (body.schedule ?? []).map(s => new CourseSchedule(crypto.randomUUID(), s.uuid || crypto.randomUUID(), s.start, s.end, s.weekdays, s.classroom)), body.startDate, body.endDate);
    course.schedule = course.schedule.map(s => new CourseSchedule(course.uuid, s.uuid, s.start, s.end, s.weekdays, s.classroom));
    const created = await this.courseRepo.create(course);
    this.logger.log(`Course created: ${created.uuid}`);
    return created;
  }

  async delete(user: User, uuid: string): Promise<void> {
    const course = await this.courseRepo.get(uuid);
    if (!this.canManage(user, course)) throw new ForbiddenError();
    await this.courseRepo.delete(uuid);
  }

  async update(user: User, uuid: string, body: Omit<Course, "uuid">): Promise<Course> {
    const course = await this.courseRepo.get(uuid);
    if (!this.canManage(user, course)) throw new ForbiddenError();
    const schedule = (body.schedule ?? []).map(s => new CourseSchedule(uuid, s.uuid || crypto.randomUUID(), s.start, s.end, s.weekdays, s.classroom));
    return this.courseRepo.update(uuid, { ...body, schedule });
  }

  async get(user: User, uuid: string): Promise<Course> {
    const course = await this.courseRepo.get(uuid);
    if (user.type === "Admin") return course;
    if (user.type === "Teacher" && course.ownerUuid === user.uuid) return course;
    if (user.type === "Student") {
      const enrolled = await this.enrollmentRepo.isEnrolled(uuid, user.uuid);
      if (!enrolled) throw new ForbiddenError();
      return course;
    }
    if (user.type === "Teacher") throw new ForbiddenError();
    return course;
  }

  async getAll(user: User): Promise<Course[]> {
    if (user.type === "Admin") return this.courseRepo.getAll();
    if (user.type === "Teacher") return this.courseRepo.getByOwner(user.uuid);
    return this.courseRepo.getByUser(user.uuid);
  }

  async getSchedule(_user: User, courseUuid: string): Promise<CourseSchedule[]> {
    await this.courseRepo.get(courseUuid);
    return this.scheduleRepo.getByCourse(courseUuid);
  }

  async enrollStudent(user: User, courseUuid: string, studentUuid: string): Promise<CourseEnrollment & { user?: User }> {
    const course = await this.courseRepo.get(courseUuid);
    if (!this.canManage(user, course)) throw new ForbiddenError();
    const target = await this.userRepo.getByUuid(studentUuid);
    if (target.type !== "Student") throw new ForbiddenError("Only students can be enrolled");
    const enrollment = await this.enrollmentRepo.enroll(courseUuid, studentUuid);
    this.logger.log(`Student ${studentUuid} enrolled in ${courseUuid}`);
    return { ...enrollment, user: new User(target.uuid, target.email, target.name, "", target.type, target.organizationId) };
  }

  async unenrollStudent(user: User, courseUuid: string, studentUuid: string): Promise<void> {
    const course = await this.courseRepo.get(courseUuid);
    if (!this.canManage(user, course)) throw new ForbiddenError();
    await this.enrollmentRepo.unenroll(courseUuid, studentUuid);
  }

  async listEnrollments(user: User, courseUuid: string) {
    const course = await this.courseRepo.get(courseUuid);
    if (!this.canManage(user, course)) throw new ForbiddenError();
    return this.enrollmentRepo.listByCourse(courseUuid);
  }
}
