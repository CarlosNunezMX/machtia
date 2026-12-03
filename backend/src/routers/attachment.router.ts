import { Attachment } from "@models/attachment";
import Elysia from "elysia";
import { AttachmentModels } from "../dto/attachment.model";
import { AttachmentRepo } from "../infrastructure/attachment";

export const AttachmentRouter = new Elysia({ prefix: "/file" }).post(
  "/attach",
  async ({ body }) => {
    const savedPath = `/uploads/${Date.now()}-${body.file.name}`;
    await Bun.write(`.${savedPath}`, body.file);

    const uploadAttachment = new Attachment(
      crypto.randomUUID(),
      body.ownerUuid,
      body.courseUuid,
      body.assignmentUuid,
      savedPath,
      body.file.name,
      body.file.type,
    );

    return await AttachmentRepo.create(uploadAttachment);
  },
  {
    body: AttachmentModels.UploadAttachment,
  },
);
