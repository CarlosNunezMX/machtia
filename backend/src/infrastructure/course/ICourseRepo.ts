import { Course } from "@models/course";

export interface ICourseRepo {
  create(course: Course): Promise<Course>;
  delete(uuid: string): Promise<void>;
  update(uuid: string, body: Omit<Course, "uuid" | "schedule"> & { schedule: Course["schedule"] }): Promise<Course>;
  get(uuid: string): Promise<Course>;
  getAll(): Promise<Course[]>;
  search(query: string): Promise<Course[]>;
  getByUser(userUuid: string): Promise<Course[]>;
  getByOwner(ownerUuid: string): Promise<Course[]>;
}
