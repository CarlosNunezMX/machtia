import { AssignmentRepo } from "@infrastructure/assignment";
import { CourseRepo } from "@infrastructure/course";
import { attachmentRepo } from "@infrastructure/attachment";
import { AssignmentService } from "../assignment.service";
export const assignmentService = new AssignmentService(AssignmentRepo, CourseRepo, attachmentRepo);
