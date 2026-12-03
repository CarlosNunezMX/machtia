import { SubmissionRepo } from "@infrastructure/submission";
import { AssignmentRepo } from "@infrastructure/assignment";
import { attachmentRepo } from "@infrastructure/attachment";
import { CourseRepo } from "@infrastructure/course";
import { SubmissionService } from "../submission.service";
export const submissionService = new SubmissionService(SubmissionRepo, AssignmentRepo, attachmentRepo, CourseRepo);
