import Elysia from "elysia";
import { cors } from "@elysiajs/cors";
import { openapi } from "@elysia/openapi";
import { AuthRouter } from "./auth.router";
import { HttpError } from "@errors/shared/Error";
import { UserRouter } from "./user.router";
import { CourseRouter } from "./course.router";
import { AssignmentRouter } from "./assignment.router";
import { SubmissionRouter } from "./submission.router";
import { AttachmentRouter } from "./attachment.router";

export const MainRouter = new Elysia()
  .use(
    cors({
      origin: ["http://localhost:3001", "http://127.0.0.1:3001"],
      allowedHeaders: ["Authorization", "Content-Type"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    }),
  )
  .error({ HttpError })
  .onError(({ error, status, code }) => {
    if (error instanceof HttpError) return status(error.status, { message: error.response, code: error.status });
    if (code === "NOT_FOUND") return status(404, { message: "Not found", code: 404 });
    console.error(error);
    return status(500, { message: "Internal server error", code: 500 });
  })
  .use(
    openapi({
      path: "/openapi",
      openapiVersion: "3.1.0",
      documentation: {
        info: {
          title: "Machtia API",
          version: "1.0.0",
          description:
            "REST API for Machtia, a classroom platform for courses, assignments, submissions, and file attachments. Protected endpoints require the Bearer session token returned by POST /auth/signIn. Access is role-based (Admin, Teacher, Student); public registration is disabled and users are created by admins. Attachment metadata and file downloads are currently public.",
        },
        tags: [
          { name: "Auth", description: "Authentication and session issuance." },
          { name: "Users", description: "User profile and admin user management." },
          { name: "Courses", description: "Course management, schedules, and enrollments." },
          { name: "Assignments", description: "Course assignments and assignment queries." },
          { name: "Submissions", description: "Student submissions, files, and grading." },
          { name: "Attachments", description: "Assignment attachment upload and file access." },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
              description: "Session token returned by POST /auth/signIn.",
            },
          },
        },
      },
    }),
  )
  .use(AuthRouter)
  .use(UserRouter)
  .use(CourseRouter)
  .use(AssignmentRouter)
  .use(SubmissionRouter)
  .use(AttachmentRouter);

export type App = typeof MainRouter;
