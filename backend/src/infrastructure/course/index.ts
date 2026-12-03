import { db } from "@providers/database";
import { DrizzleCourseRepo } from "./DrizzleCourseRepo";
import { DrizzleCourseScheduleRepo } from "./DrizzleCourseScheduleRepo";
import { DrizzleCourseEnrollmentRepo } from "./DrizzleCourseEnrollmentRepo";

export const CourseRepo = new DrizzleCourseRepo(db);
export const CourseScheduleRepo = new DrizzleCourseScheduleRepo(db);
export const CourseEnrollmentRepo = new DrizzleCourseEnrollmentRepo(db);
