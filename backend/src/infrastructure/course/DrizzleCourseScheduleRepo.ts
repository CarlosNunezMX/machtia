import { and, eq, inArray } from "drizzle-orm";
import NotFoundError from "@errors/NotFound";
import { CourseSchedule } from "@models/courseSchedule";
import { scheduleTable } from "@providers/database/schema";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { ICScheduleRepo } from "./ICourseScheduleRepo";

type Row = typeof scheduleTable.$inferSelect;
const toDomain = (r: Row) => new CourseSchedule(r.courseUuid, r.uuid, r.start, r.end, r.weekdays, r.classroom);

export class DrizzleCourseScheduleRepo extends DrizzleRepo implements ICScheduleRepo {
  async get(uuid: string): Promise<CourseSchedule> {
    const [row] = await this.client.select().from(scheduleTable).where(eq(scheduleTable.uuid, uuid)).limit(1);
    if (!row) throw new NotFoundError();
    return toDomain(row);
  }
  async getManyByUuid(uuids: string[]): Promise<CourseSchedule[]> {
    if (!uuids.length) return [];
    return (await this.client.select().from(scheduleTable).where(inArray(scheduleTable.uuid, uuids))).map(toDomain);
  }
  async getByCourse(courseUuid: string): Promise<CourseSchedule[]> {
    return (await this.client.select().from(scheduleTable).where(eq(scheduleTable.courseUuid, courseUuid))).map(toDomain);
  }
  async create(schedule: CourseSchedule): Promise<CourseSchedule> {
    const [row] = await this.client.insert(scheduleTable).values({
      uuid: schedule.uuid, courseUuid: schedule.courseUuid, start: schedule.start, end: schedule.end, weekdays: schedule.weekdays, classroom: schedule.classroom,
    }).returning();
    if (!row) throw new Error("Failed to create schedule");
    return toDomain(row);
  }
  async createMany(schedules: CourseSchedule[]): Promise<CourseSchedule[]> {
    if (!schedules.length) return [];
    const rows = await this.client.insert(scheduleTable).values(schedules.map(s => ({
      uuid: s.uuid, courseUuid: s.courseUuid, start: s.start, end: s.end, weekdays: s.weekdays, classroom: s.classroom,
    }))).returning();
    return rows.map(toDomain);
  }
  async update(uuid: string, body: Omit<CourseSchedule, "uuid" | "courseUuid">): Promise<CourseSchedule> {
    const [row] = await this.client.update(scheduleTable).set(body).where(eq(scheduleTable.uuid, uuid)).returning();
    if (!row) throw new NotFoundError();
    return toDomain(row);
  }
  async updateMany(body: (Partial<Omit<CourseSchedule, "courseUuid">> & { uuid: string })[]): Promise<CourseSchedule[]> {
    const out: CourseSchedule[] = [];
    for (const b of body) {
      const { uuid, ...rest } = b;
      const [row] = await this.client.update(scheduleTable).set(rest).where(eq(scheduleTable.uuid, uuid)).returning();
      if (row) out.push(toDomain(row));
    }
    return out;
  }
  async deleteByCourse(courseUuid: string): Promise<void> {
    await this.client.delete(scheduleTable).where(eq(scheduleTable.courseUuid, courseUuid));
  }
  async delete(uuid: string): Promise<void> {
    await this.client.delete(scheduleTable).where(eq(scheduleTable.uuid, uuid));
  }
  async deleteMany(uuids: string[]): Promise<void> {
    if (!uuids.length) return;
    await this.client.delete(scheduleTable).where(inArray(scheduleTable.uuid, uuids));
  }
}
