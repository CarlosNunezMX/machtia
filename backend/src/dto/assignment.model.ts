import { t } from "elysia";
import { Model2Types } from "./shared";
import { AttachmentModels } from "./attachment.model";

const assignment = t.Object({
  uuid: t.String(),
  courseUuid: t.String(),
  title: t.String(),
  body: t.String(),
  createdAt: t.Date(),
  updatedAt: t.Date(),
  dueAt: t.Nullable(t.Date()),
  lateSubmissionsAllowed: t.Boolean(),
  attachments: t.Array(AttachmentModels.attachment),
});

export const AssignmentModels = {
  create: t.Object({
    courseUuid: t.String({ format: "uuid" }),
    title: t.String(),
    body: t.String(),
    dueAt: t.Nullable(t.String()),
    lateSubmissionsAllowed: t.Boolean({ default: false }),
  }),
  update: t.Partial(t.Object({
    courseUuid: t.String({ format: "uuid" }),
    title: t.String(),
    body: t.String(),
    dueAt: t.Nullable(t.String()),
    lateSubmissionsAllowed: t.Boolean(),
  })),
  assignment,
  assignments: t.Array(assignment),
};

export type AssignmentModels = Model2Types<typeof AssignmentModels>;
