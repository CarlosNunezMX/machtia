import Elysia, { t } from "elysia";
import { AuthMiddlewares } from "@services/auth/AuthMiddlewares";
import { UserRepo } from "@infrastructure/user";
import { AuthModels } from "@dto/auth.model";
import { SubmissionModels } from "@dto/submission.model";
import { SharedModels } from "@dto/shared";
import { submissionService } from "@services/submission";

const errorResponses = {
  401: SharedModels.httpError,
  403: SharedModels.httpError,
  404: SharedModels.httpError,
  500: SharedModels.httpError,
};

export const SubmissionRouter = new Elysia({ prefix: "/submissions", detail: { tags: ["Submissions"] } })
  .use(AuthMiddlewares(UserRepo))
  .post("/", ({ user, body }) => submissionService.create(user, body), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    body: SubmissionModels.create,
    response: { 200: SubmissionModels.submission, ...errorResponses },
    detail: {
      summary: "Create submission",
      operationId: "submissionsCreate",
      description: "Creates or returns the current user's submission for an assignment. Students must be enrolled in the course; late submissions are rejected unless the assignment allows them. Admins may also create a submission for their own account.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Student, Admin",
    },
  })
  .get("/", ({ user }) => submissionService.getAll(user), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    response: { 200: SubmissionModels.submissions, ...errorResponses },
    detail: {
      summary: "List submissions",
      operationId: "submissionsList",
      description: "Returns submissions visible to the current user based on role and ownership.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher, Student",
    },
  })
  .get("/course/:courseUuid", ({ user, params }) => submissionService.getByCourse(user, params.courseUuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ courseUuid: t.String({ description: "Course UUID", format: "uuid" }) }),
    response: { 200: SubmissionModels.submissions, ...errorResponses },
    detail: {
      summary: "List submissions by course",
      operationId: "submissionsListByCourse",
      description: "Returns submissions for a course. Students receive only their own submissions; this handler does not check course enrollment. Admins and the course owner can see all submissions.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner), Student (enrolled)",
    },
  })
  .get("/assignment/:assignmentUuid", ({ user, params }) => submissionService.getByAssignment(user, params.assignmentUuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ assignmentUuid: t.String({ description: "Assignment UUID", format: "uuid" }) }),
    response: { 200: SubmissionModels.submissions, ...errorResponses },
    detail: {
      summary: "List submissions by assignment",
      operationId: "submissionsListByAssignment",
      description: "Returns submissions for an assignment. Students only see their own submissions.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner), Student (enrolled)",
    },
  })
  .get("/user/:userUuid", ({ user, params }) => submissionService.getByUser(user, params.userUuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ userUuid: t.String({ description: "User UUID", format: "uuid" }) }),
    response: { 200: SubmissionModels.submissions, ...errorResponses },
    detail: {
      summary: "List submissions by user",
      operationId: "submissionsListByUser",
      description: "Returns submissions for a specific user. Non-admins can only query themselves.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, or self",
    },
  })
  .get("/:uuid", ({ user, params }) => submissionService.get(user, params.uuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Submission UUID", format: "uuid" }) }),
    response: { 200: SubmissionModels.submission, ...errorResponses },
    detail: {
      summary: "Get submission",
      operationId: "submissionsGetByUuid",
      description: "Returns a submission by UUID when the user has access.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (course owner), Student (owner)",
    },
  })
  .put("/:uuid", ({ user, params, body }) => submissionService.update(user, params.uuid, body), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Submission UUID", format: "uuid" }) }),
    body: SubmissionModels.grade,
    response: { 200: SubmissionModels.submission, ...errorResponses },
    detail: {
      summary: "Grade submission",
      operationId: "submissionsGrade",
      description: "Sets the submission grade. Send null to clear an existing grade; only admins and the course owner can grade.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (course owner)",
    },
  })
  .post("/:uuid/files", ({ user, params, body }) => submissionService.createFile(user, params.uuid, body.file), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Submission UUID", format: "uuid" }) }),
    body: t.Object({ file: t.File({ description: "File to attach to the submission" }) }),
    response: { 200: SubmissionModels.submission, ...errorResponses },
    detail: {
      summary: "Upload submission file",
      operationId: "submissionsUploadFile",
      description: "Uploads a file to a submission and stores it in the configured bucket.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Student (submission owner)",
    },
  })
  .delete("/:uuid", async ({ user, params }) => { await submissionService.delete(user, params.uuid); return { ok: true }; }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Submission UUID", format: "uuid" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Delete submission",
      operationId: "submissionsDelete",
      description: "Deletes a submission and its uploaded files.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Student (owner)",
    },
  })
  .delete("/files/:fileUuid", async ({ user, params }) => { await submissionService.deleteFile(user, params.fileUuid); return { ok: true }; }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ fileUuid: t.String({ description: "Attachment UUID", format: "uuid" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Delete submission file",
      operationId: "submissionsDeleteFile",
      description: "Deletes a file attached to a submission.",
      tags: ["Submissions"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Student (owner)",
    },
  });
