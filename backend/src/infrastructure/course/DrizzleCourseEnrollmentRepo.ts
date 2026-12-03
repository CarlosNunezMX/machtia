import { and, eq } from "drizzle-orm";
import { DrizzleRepo } from "../shared/DrizzleRepo";
import { ICourseEnrollmentRepo } from "./ICourseEnrollmentRepo";
import { courseEnrollmentTable, userTable } from "@providers/database/schema";
import { CourseEnrollment } from "@models/courseEnrollment";
import { User, UserType } from "@models/user";

type EnrollRow = typeof courseEnrollmentTable.$inferSelect;

const toDomain = (r: EnrollRow) =>
  new CourseEnrollment(r.uuid, r.userUuid, r.courseUuid, r.status, r.createdAt, r.updatedAt);

export class DrizzleCourseEnrollmentRepo extends DrizzleRepo implements ICourseEnrollmentRepo {
  async enroll(courseUuid: string, userUuid: string): Promise<CourseEnrollment> {
    const existing = await this.client
      .select()
      .from(courseEnrollmentTable)
      .where(and(eq(courseEnrollmentTable.courseUuid, courseUuid), eq(courseEnrollmentTable.userUuid, userUuid)))
      .limit(1);
    if (existing[0]) {
      const [updated] = await this.client
        .update(courseEnrollmentTable)
        .set({ status: true })
        .where(eq(courseEnrollmentTable.uuid, existing[0].uuid))
        .returning();
      return toDomain(updated);
    }
    const [row] = await this.client
      .insert(courseEnrollmentTable)
      .values({ courseUuid, userUuid, status: true })
      .returning();
    return toDomain(row);
  }

  async unenroll(courseUuid: string, userUuid: string): Promise<void> {
    await this.client
      .delete(courseEnrollmentTable)
      .where(and(eq(courseEnrollmentTable.courseUuid, courseUuid), eq(courseEnrollmentTable.userUuid, userUuid)));
  }

  async listByCourse(courseUuid: string) {
    const rows = await this.client
      .select({ enrollment: courseEnrollmentTable, user: userTable })
      .from(courseEnrollmentTable)
      .innerJoin(userTable, eq(courseEnrollmentTable.userUuid, userTable.uuid))
      .where(eq(courseEnrollmentTable.courseUuid, courseUuid));
    return rows.map((r) => {
      const e = toDomain(r.enrollment);
      const u = r.user;
      const user = new User(u.uuid, u.email, u.name, "", u.type as UserType, u.organizationId ?? undefined);
      return { ...e, user };
    });
  }

  async isEnrolled(courseUuid: string, userUuid: string): Promise<boolean> {
    const rows = await this.client
      .select({ uuid: courseEnrollmentTable.uuid })
      .from(courseEnrollmentTable)
      .where(and(eq(courseEnrollmentTable.courseUuid, courseUuid), eq(courseEnrollmentTable.userUuid, userUuid), eq(courseEnrollmentTable.status, true)))
      .limit(1);
    return rows.length > 0;
  }
}
