import { CourseRepo, CourseScheduleRepo, CourseEnrollmentRepo } from "@infrastructure/course";
import { UserRepo } from "@infrastructure/user";
import { CourseService } from "../course.service";

export const courseService = new CourseService(CourseRepo, CourseScheduleRepo, CourseEnrollmentRepo, UserRepo);
