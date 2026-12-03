import { t } from "elysia";
import { Model2Types } from "./shared";
import { AttachmentModels } from "./attachment.model";

const submission = t.Object({
  uuid: t.String(),
  ownerUuid: t.String(),
  courseUuid: t.String(),
  assignmentUuid: t.String(),
  createdAt: t.Date(),
  updatedAt: t.Date(),
  grade: t.Optional(t.Nullable(t.Number())),
  attachments: t.Array(AttachmentModels.attachment),
});

export const SubmissionModels = {
  create: t.Object({ assignmentUuid: t.String({ format: "uuid" }) }),
  grade: t.Object({ grade: t.Nullable(t.Number()) }),
  submission,
  submissions: t.Array(submission),
};

export type SubmissionModels = Model2Types<typeof SubmissionModels>;
