import Elysia, { t } from "elysia";
import { AuthMiddlewares } from "@services/auth/AuthMiddlewares";
import { UserRepo } from "@infrastructure/user";
import { AuthModels } from "@dto/auth.model";
import { CourseModels } from "@dto/course.model";
import { SharedModels } from "@dto/shared";
import { courseService } from "@services/course";
import { Course } from "@models/course";
import { CourseSchedule } from "@models/courseSchedule";

const toCourse = (b: any) => ({
  ownerUuid: b.ownerUuid,
  name: b.name,
  description: b.description,
  openEnrollment: b.openEnrollment === undefined ? undefined : Boolean(b.openEnrollment),
  startDate: new Date(b.startDate),
  endDate: new Date(b.endDate),
  schedule: (b.schedule ?? []).map((s: any) => new CourseSchedule(s.courseUuid ?? "", s.uuid ?? crypto.randomUUID(), s.start, s.end, s.weekdays, s.classroom)),
}) as Omit<Course, "uuid">;

const errorResponses = {
  401: SharedModels.httpError,
  403: SharedModels.httpError,
  404: SharedModels.httpError,
  500: SharedModels.httpError,
};

export const CourseRouter = new Elysia({ prefix: "/courses", detail: { tags: ["Courses"] } })
  .use(AuthMiddlewares(UserRepo))
  .post("/", ({ user, body }) => courseService.create(user, toCourse(body)), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    body: CourseModels.create,
    response: { 200: CourseModels.course, ...errorResponses },
    detail: {
      summary: "Create course",
      operationId: "coursesCreate",
      description: "Creates a course with schedule entries.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher",
    },
  })
  .get("/", ({ user }) => courseService.getAll(user), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    response: { 200: CourseModels.courses, ...errorResponses },
    detail: {
      summary: "List courses",
      operationId: "coursesList",
      description: "Returns courses visible to the current user: all for admins, owned for teachers, enrolled for students.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher, Student",
    },
  })
  .get("/search", ({ user, query }) => courseService.search(user, query.q ?? ""), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    query: t.Object({ q: t.Optional(t.String({ description: "Course name, description, or Course ID" })) }),
    response: { 200: CourseModels.courses, ...errorResponses },
    detail: {
      summary: "Search courses",
      operationId: "coursesSearch",
      description: "Searches courses for discovery and enrollment. Name and description searches only return open-enrollment courses; searching by Course ID returns any matching course.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Any authenticated user",
    },
  })
  .get("/:uuid", ({ user, params }) => courseService.get(user, params.uuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID or Course ID prefix" }) }),
    response: { 200: CourseModels.course, ...errorResponses },
    detail: {
      summary: "Get course",
      operationId: "coursesGetByUuid",
      description: "Returns a course by UUID if the user has access.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner), Student (enrolled)",
    },
  })
  .put("/:uuid", ({ user, params, body }) => courseService.update(user, params.uuid, toCourse(body)), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID or Course ID prefix" }) }),
    body: CourseModels.update,
    response: { 200: CourseModels.course, ...errorResponses },
    detail: {
      summary: "Update course",
      operationId: "coursesUpdate",
      description: "Updates course details and replaces its schedule.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner)",
    },
  })
  .delete("/:uuid", async ({ user, params }) => { await courseService.delete(user, params.uuid); return { ok: true }; }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID or Course ID prefix" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Delete course",
      operationId: "coursesDelete",
      description: "Deletes a course and its related records.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner)",
    },
  })
  .get("/:uuid/schedule", ({ user, params }) => courseService.getSchedule(user, params.uuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID or Course ID prefix" }) }),
    response: { 200: CourseModels.schedules, ...errorResponses },
    detail: {
      summary: "Get course schedule",
      operationId: "coursesGetSchedule",
      description: "Returns schedule entries for an existing course. Any authenticated user can call this endpoint.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Any authenticated user",
    },
  })
  .post("/:uuid/enrollments", ({ user, params, body }) => courseService.enrollStudent(user, params.uuid, body.userUuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID or Course ID prefix" }) }),
    body: CourseModels.enroll,
    response: { 200: CourseModels.enrollment, ...errorResponses },
    detail: {
      summary: "Enroll student",
      operationId: "coursesEnrollStudent",
      description: "Enrolls a student in a course. Only students can be enrolled.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner)",
    },
  })
  .get("/:uuid/enrollments", ({ user, params }) => courseService.listEnrollments(user, params.uuid), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID or Course ID prefix" }) }),
    response: { 200: CourseModels.enrollments, ...errorResponses },
    detail: {
      summary: "List course enrollments",
      operationId: "coursesListEnrollments",
      description: "Lists enrolled students for a course.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner)",
    },
  })
  .delete("/:uuid/enrollments/:userUuid", async ({ user, params }) => {
    await courseService.unenrollStudent(user, params.uuid, params.userUuid);
    return { ok: true };
  }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "Course UUID", format: "uuid" }), userUuid: t.String({ description: "Student user UUID" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Unenroll student",
      operationId: "coursesUnenrollStudent",
      description: "Removes a student enrollment from a course.",
      tags: ["Courses"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin, Teacher (owner)",
    },
  });
