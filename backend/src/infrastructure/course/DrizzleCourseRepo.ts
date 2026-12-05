import { and, eq, getTableColumns, ilike, or, sql } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { ICourseRepo } from "./ICourseRepo";
import { Course } from "@models/course";
import { CourseSchedule } from "@models/courseSchedule";
import { courseEnrollmentTable, courseTable, scheduleTable } from "@providers/database/schema";

const fullUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidPrefix = /^[0-9a-f][0-9a-f-]{7,35}$/i;

export class DrizzleCourseRepo extends DrizzleRepo implements ICourseRepo {
  private mapCourses(rows: { uuid: string; ownerUuid: string; name: string; description: string; openEnrollment: boolean; startDate: Date; endDate: Date; schedule: typeof scheduleTable.$inferSelect | null }[]): Course[] {
    const courses = new Map<string, any>();
    const schedules = new Map<string, CourseSchedule[]>();
    for (const row of rows) {
      const { schedule, ...course } = row;
      if (!courses.has(course.uuid)) { courses.set(course.uuid, course); schedules.set(course.uuid, []); }
      if (schedule) schedules.get(course.uuid)!.push(new CourseSchedule(schedule.courseUuid, schedule.uuid, schedule.start, schedule.end, schedule.weekdays, schedule.classroom));
    }
    return [...courses.entries()].map(([uuid, course]) => new Course(course.uuid, course.ownerUuid, course.name, course.description, schedules.get(uuid)!, course.startDate, course.endDate, course.openEnrollment));
  }

  async create(body: Course): Promise<Course> {
    const [course] = await this.client.insert(courseTable).values({
      uuid: body.uuid, ownerUuid: body.ownerUuid, name: body.name, description: body.description, openEnrollment: body.openEnrollment,
      startDate: body.startDate, endDate: body.endDate,
    }).returning();
    if (!course) throw new Error("Failed to create course");
    let schedules: typeof scheduleTable.$inferSelect[] = [];
    if (body.schedule.length) {
      schedules = await this.client.insert(scheduleTable).values(body.schedule.map(item => ({
        uuid: item.uuid, courseUuid: course.uuid, classroom: item.classroom, end: item.end, start: item.start, weekdays: item.weekdays,
      }))).returning();
    }
    return new Course(course.uuid, course.ownerUuid, course.name, course.description,
      schedules.map(i => new CourseSchedule(i.courseUuid, i.uuid, i.start, i.end, i.weekdays, i.classroom)), course.startDate, course.endDate, course.openEnrollment);
  }

  async delete(uuid: string): Promise<void> {
    await this.client.delete(courseTable).where(eq(courseTable.uuid, uuid));
  }

  async update(uuid: string, body: Omit<Course, "uuid" | "schedule"> & { schedule: Course["schedule"] }): Promise<Course> {
    const [course] = await this.client.update(courseTable).set({
      ownerUuid: body.ownerUuid, name: body.name, description: body.description, openEnrollment: body.openEnrollment,
      startDate: body.startDate, endDate: body.endDate,
    }).where(eq(courseTable.uuid, uuid)).returning();
    if (!course) throw new NotFoundError();
    await this.client.delete(scheduleTable).where(eq(scheduleTable.courseUuid, uuid));
    let schedules: typeof scheduleTable.$inferSelect[] = [];
    if (body.schedule.length) {
      schedules = await this.client.insert(scheduleTable).values(body.schedule.map(item => ({
        uuid: item.uuid || crypto.randomUUID(), courseUuid: uuid, classroom: item.classroom, end: item.end, start: item.start, weekdays: item.weekdays,
      }))).returning();
    }
    return new Course(course.uuid, course.ownerUuid, course.name, course.description,
      schedules.map(i => new CourseSchedule(i.courseUuid, i.uuid, i.start, i.end, i.weekdays, i.classroom)), course.startDate, course.endDate, course.openEnrollment);
  }

  async get(identifier: string): Promise<Course> {
    const value = identifier.trim();
    const condition = fullUuid.test(value)
      ? eq(courseTable.uuid, value)
      : uuidPrefix.test(value)
        ? sql`${courseTable.uuid}::text ILIKE ${`${value.toLowerCase()}%`}`
        : undefined;
    if (!condition) throw new NotFoundError();
    const rows = await this.client.select({ ...getTableColumns(courseTable), schedule: scheduleTable }).from(courseTable)
      .leftJoin(scheduleTable, eq(courseTable.uuid, scheduleTable.courseUuid)).where(condition);
    const mapped = this.mapCourses(rows as any);
    if (!mapped[0]) throw new NotFoundError();
    return mapped[0];
  }

  async getAll(): Promise<Course[]> {
    const rows = await this.client.select({ ...getTableColumns(courseTable), schedule: scheduleTable }).from(courseTable)
      .leftJoin(scheduleTable, eq(courseTable.uuid, scheduleTable.courseUuid));
    return this.mapCourses(rows as any);
  }

  async search(query: string): Promise<Course[]> {
    const term = query.trim();
    const isId = fullUuid.test(term) || uuidPrefix.test(term);
    // Course IDs expose private courses; name/description search only surfaces open enrollment courses.
    const where = !term
      ? eq(courseTable.openEnrollment, true)
      : isId
        ? sql`${courseTable.uuid}::text ILIKE ${`${term.toLowerCase()}%`}`
        : and(
            eq(courseTable.openEnrollment, true),
            or(
              ilike(courseTable.name, `%${term}%`),
              ilike(courseTable.description, `%${term}%`),
            ),
          );
    const rows = await this.client.select({ ...getTableColumns(courseTable), schedule: scheduleTable }).from(courseTable)
      .leftJoin(scheduleTable, eq(courseTable.uuid, scheduleTable.courseUuid)).where(where);
    return this.mapCourses(rows as any);
  }

  async getByUser(user: string): Promise<Course[]> {
    const rows = await this.client.select({ ...getTableColumns(courseTable), schedule: scheduleTable }).from(courseEnrollmentTable)
      .innerJoin(courseTable, eq(courseEnrollmentTable.courseUuid, courseTable.uuid))
      .leftJoin(scheduleTable, eq(courseTable.uuid, scheduleTable.courseUuid)).where(eq(courseEnrollmentTable.userUuid, user));
    return this.mapCourses(rows as any);
  }

  async getByOwner(ownerUuid: string): Promise<Course[]> {
    const rows = await this.client.select({ ...getTableColumns(courseTable), schedule: scheduleTable }).from(courseTable)
      .leftJoin(scheduleTable, eq(courseTable.uuid, scheduleTable.courseUuid)).where(eq(courseTable.ownerUuid, ownerUuid));
    return this.mapCourses(rows as any);
  }
}
