import Elysia, { t } from "elysia";
import { AuthMiddlewares } from "@services/auth/AuthMiddlewares";
import { UserRepo } from "@infrastructure/user";
import { AuthModels } from "@dto/auth.model";
import { AttachmentModels } from "@dto/attachment.model";
import { SharedModels } from "@dto/shared";
import { attachmentRepo } from "@infrastructure/attachment";
import { assignmentService } from "@services/assignment";
import Bucket from "@bucket";
import { Attachment } from "@models/attachment";
import ForbiddenError from "@errors/Forbidden";

const errorResponses = {
  401: SharedModels.httpError,
  403: SharedModels.httpError,
  404: SharedModels.httpError,
  500: SharedModels.httpError,
};

export const AttachmentRouter = new Elysia({ prefix: "/attachments", detail: { tags: ["Attachments"] } })
  .use(AuthMiddlewares(UserRepo))
  .post("/", async ({ user, body }) => {
    await assignmentService.get(user, body.assignmentUuid);
    if (user.type === "Student") throw new ForbiddenError();
    const path = `assignments/${body.assignmentUuid}/${crypto.randomUUID()}-${body.file.name}`;
    await Bucket.write(path, new Uint8Array(await body.file.arrayBuffer()));
    const att = new Attachment(crypto.randomUUID(), user.uuid, body.courseUuid, body.assignmentUuid, path, body.file.name, body.file.type || "application/octet-stream");
    return attachmentRepo.create(att);
  }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    body: AttachmentModels.UploadAttachment,
    response: { 200: AttachmentModels.attachment, ...errorResponses },
    detail: {
      summary: "Upload assignment attachment",
      operationId: "attachmentsUploadAssignmentFile",
      description: "Uploads an assignment file to the configured object-storage bucket. Admins and the assignment's course owner may upload; students cannot.",
      tags: ["Attachments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (course owner)",
    },
  })
  .get("/:uuid", async ({ params }) => attachmentRepo.get(params.uuid), {
    params: t.Object({ uuid: t.String({ description: "Attachment UUID", format: "uuid" }) }),
    response: { 200: AttachmentModels.attachment, 404: SharedModels.httpError, 500: SharedModels.httpError },
    detail: {
      summary: "Get attachment metadata",
      operationId: "attachmentsGetMetadata",
      description: "Returns metadata for an attachment. Use the file endpoint to download its contents.",
      tags: ["Attachments"],
      "x-target-user": "Public (metadata only)",
    },
  })
  .get("/:uuid/file", async ({ params, set }) => {
    const att = await attachmentRepo.get(params.uuid);
    const bytes = await Bucket.file(att.file);
    set.headers["content-type"] = att.mime;
    return bytes;
  }, {
    params: t.Object({ uuid: t.String({ description: "Attachment UUID", format: "uuid" }) }),
    response: { 200: t.Uint8Array(), 404: SharedModels.httpError, 500: SharedModels.httpError },
    detail: {
      summary: "Download attachment file",
      operationId: "attachmentsDownloadFile",
      description: "Downloads the attachment bytes with the stored MIME type.",
      tags: ["Attachments"],
      "x-target-user": "Public",
    },
  })
  .delete("/:uuid", async ({ user, params }) => {
    const att = await attachmentRepo.get(params.uuid);
    if (user.type !== "Admin" && att.ownerUuid !== user.uuid) throw new ForbiddenError();
    try { await Bucket.delete(att.file); } catch {}
    await attachmentRepo.delete(att.uuid);
    return { ok: true };
  }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Attachment UUID", format: "uuid" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Delete attachment",
      operationId: "attachmentsDelete",
      description: "Deletes attachment metadata and removes the underlying object from storage.",
      tags: ["Attachments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, attachment owner",
    },
  });
