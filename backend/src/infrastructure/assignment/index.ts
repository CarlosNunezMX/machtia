import { db } from "@providers/database";
import { DrizzleAssignmentRepo } from "./DrizzleAssignmentRepo";

export const AssignmentRepo = new DrizzleAssignmentRepo(db);
