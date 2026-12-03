import { CourseSchedule } from "@models/courseSchedule";

export interface ICScheduleRepo {
  get(uuid: string): Promise<CourseSchedule>;
  getManyByUuid(uuids: string[]): Promise<CourseSchedule[]>;
  getByCourse(courseUuid: string): Promise<CourseSchedule[]>;
  create(schedule: CourseSchedule): Promise<CourseSchedule>;
  createMany(schedules: CourseSchedule[]): Promise<CourseSchedule[]>;
  update(uuid: string, body: Omit<CourseSchedule, "uuid" | "courseUuid">): Promise<CourseSchedule>;
  updateMany(body: (Partial<Omit<CourseSchedule, "courseUuid">> & { uuid: string })[]): Promise<CourseSchedule[]>;
  deleteByCourse(courseUuid: string): Promise<void>;
  delete(uuid: string): Promise<void>;
  deleteMany(uuids: string[]): Promise<void>;
}
