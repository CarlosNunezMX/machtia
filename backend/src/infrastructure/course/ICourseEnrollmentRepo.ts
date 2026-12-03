import { CourseEnrollment } from "@models/courseEnrollment";
import { User } from "@models/user";

export interface ICourseEnrollmentRepo {
  enroll(courseUuid: string, userUuid: string): Promise<CourseEnrollment>;
  unenroll(courseUuid: string, userUuid: string): Promise<void>;
  listByCourse(courseUuid: string): Promise<Array<CourseEnrollment & { user?: User }>>;
  isEnrolled(courseUuid: string, userUuid: string): Promise<boolean>;
}
