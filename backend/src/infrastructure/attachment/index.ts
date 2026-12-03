import { db } from "@providers/database";
import { DrizzleAttachmentRepo } from "./DrizzleAttachmentRepo";

export const AttachmentRepo = new DrizzleAttachmentRepo(db);
