import { t } from "elysia";
import { Model2Types } from "./shared";

export const AttachmentModels = {
  UploadAttachment: t.Object({
    courseUuid: t.String({
      description: "Uuid of the course the attachment is in",
    }),
    assignmentUuid: t.String({ description: "Uuid of the assignment" }),
    file: t.File({
      description: "The uploaded file",
      type: ["image/*", "application/*", "text/*", "audio/*", "video/*"],
    }),
  }),

  attachment: t.Object({
    uuid: t.String({ description: "Attachment uuid" }),
    ownerUuid: t.String({ description: "Uuid of the owner of the attachment" }),
    courseUuid: t.String({ description: "Uuid of the course the attachment is in" }),
    assignmentUuid: t.String({ description: "Uuid of the assignment" }),
    file: t.String({ description: "file route/url" }),
    name: t.String({ description: "file name" }),
    mime: t.String({ description: "file MIME type" }),
    createdAt: t.Optional(t.Date()),
    submissionUuid: t.Optional(t.Nullable(t.String())),
  }),

  attachments: t.Array(t.Object({
    uuid: t.String(),
    ownerUuid: t.String(),
    courseUuid: t.String(),
    assignmentUuid: t.String(),
    file: t.String(),
    name: t.String(),
    mime: t.String(),
    createdAt: t.Optional(t.Date()),
    submissionUuid: t.Optional(t.Nullable(t.String())),
  })),
} as const;

export type AttachmentModels = Model2Types<typeof AttachmentModels>;
