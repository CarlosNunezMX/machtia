import Elysia, { t } from "elysia";
import { AuthMiddlewares } from "@services/auth/AuthMiddlewares";
import { UserRepo } from "@infrastructure/user";
import { AuthModels } from "@dto/auth.model";
import { AssignmentModels } from "@dto/assignment.model";
import { SharedModels } from "@dto/shared";
import { assignmentService } from "@services/assignment";

const errorResponses = {
  401: SharedModels.httpError,
  403: SharedModels.httpError,
  404: SharedModels.httpError,
  500: SharedModels.httpError,
};

export const AssignmentRouter = new Elysia({ prefix: "/assignments", detail: { tags: ["Assignments"] } })
  .use(AuthMiddlewares(UserRepo))
  .post("/", ({ user, body }) => assignmentService.create(user, { ...body, dueAt: body.dueAt ? new Date(body.dueAt) : null }), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    body: AssignmentModels.create,
    response: { 200: AssignmentModels.assignment, ...errorResponses },
    detail: {
      summary: "Create assignment",
      operationId: "assignmentsCreate",
      description: "Creates an assignment in a course.",
      tags: ["Assignments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (course owner)",
    },
  })
  .get("/unsubmitted", ({ user }) => assignmentService.getUnsubmitted(user), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    response: { 200: AssignmentModels.assignments, ...errorResponses },
    detail: {
      summary: "List unsubmitted assignments",
      operationId: "assignmentsListUnsubmitted",
      description: "Returns assignments from courses associated with the current student. Despite the route name, this currently does not filter out assignments that already have submissions.",
      tags: ["Assignments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Student",
    },
  })
  .get("/course/:courseUuid", ({ user, params }) => assignmentService.getByCourse(user, params.courseUuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ courseUuid: t.String({ description: "Course UUID", format: "uuid" }) }),
    response: { 200: AssignmentModels.assignments, ...errorResponses },
    detail: {
      summary: "List assignments by course",
      operationId: "assignmentsListByCourse",
      description: "Returns assignments for a course when the user has course access.",
      tags: ["Assignments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner), Student (enrolled)",
    },
  })
  .get("/:uuid", ({ user, params }) => assignmentService.get(user, params.uuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Assignment UUID", format: "uuid" }) }),
    response: { 200: AssignmentModels.assignment, ...errorResponses },
    detail: {
      summary: "Get assignment",
      operationId: "assignmentsGetByUuid",
      description: "Returns an assignment by UUID when the user has course access.",
      tags: ["Assignments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner), Student (enrolled)",
    },
  })
  .put("/:uuid", ({ user, params, body }) => assignmentService.update(user, params.uuid, { ...body, dueAt: body.dueAt === undefined ? undefined : body.dueAt ? new Date(body.dueAt) : null } as any), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Assignment UUID", format: "uuid" }) }),
    body: AssignmentModels.update,
    response: { 200: AssignmentModels.assignment, ...errorResponses },
    detail: {
      summary: "Update assignment",
      operationId: "assignmentsUpdate",
      description: "Updates assignment fields. Course ownership rules apply.",
      tags: ["Assignments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (course owner)",
    },
  })
  .delete("/:uuid", async ({ user, params }) => { await assignmentService.delete(user, params.uuid); return { ok: true }; }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Assignment UUID", format: "uuid" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Delete assignment",
      operationId: "assignmentsDelete",
      description: "Deletes an assignment and its attachments.",
      tags: ["Assignments"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (course owner)",
    },
  });
