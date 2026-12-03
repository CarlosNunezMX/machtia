import { db } from "@providers/database";
import { DrizzleSubmissionRepo } from "./DrizzleSubmissionRepo";
export const SubmissionRepo = new DrizzleSubmissionRepo(db);
