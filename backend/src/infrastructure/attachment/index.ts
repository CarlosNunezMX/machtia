import { db } from "@providers/database";
import { AttachmentRepo } from "./AttachmentRepo";
export const attachmentRepo = new AttachmentRepo(db);
