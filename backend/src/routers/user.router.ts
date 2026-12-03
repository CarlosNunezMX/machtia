import Elysia, { t } from "elysia";
import { AuthModels } from "@dto/auth.model";
import { UserModels } from "@dto/user";
import { SharedModels } from "@dto/shared";
import { UserRepo } from "@infrastructure/user";
import { AuthMiddlewares } from "@services/auth/AuthMiddlewares";
import { authService } from "@services/auth";
import ForbiddenError from "@errors/Forbidden";

const errorResponses = {
  401: SharedModels.httpError,
  403: SharedModels.httpError,
  404: SharedModels.httpError,
  500: SharedModels.httpError,
};

export const UserRouter = new Elysia({ prefix: "/users", detail: { tags: ["Users"] } })
  .use(AuthMiddlewares(UserRepo))
  .get("/me", ({ user }) => ({ ...user, password: undefined }), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    response: { 200: UserModels.user, ...errorResponses },
    detail: {
      summary: "Get current user",
      operationId: "usersGetCurrentUser",
      description: "Returns the profile of the currently authenticated user.",
      tags: ["Users"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Authenticated user",
    },
  })
  .get("/", async ({ user }) => {
    if (user.type !== "Admin") throw new ForbiddenError();
    return (await UserRepo.get({})).map((u) => ({ ...u, password: undefined }));
  }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    response: { 200: UserModels.users, ...errorResponses },
    detail: {
      summary: "List users",
      operationId: "usersList",
      description: "Returns all users. Public registration is disabled; users are managed by admins.",
      tags: ["Users"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin",
    },
  })
  .post("/", ({ user, body }) => authService.adminCreateUser(user, body), {
    hasSession: true,
    headers: AuthModels.authHeaders,
    body: UserModels.create,
    response: { 200: UserModels.user, ...errorResponses },
    detail: {
      summary: "Create user",
      operationId: "usersCreate",
      description: "Creates a user account with the supplied credentials and role. Only admins can create users; no email verification or public registration is performed.",
      tags: ["Users"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin",
    },
  })
  .get("/:uuid", async ({ user, params }) => {
    if (user.type !== "Admin" && user.uuid !== params.uuid) throw new ForbiddenError();
    const u = await UserRepo.getByUuid(params.uuid);
    return { ...u, password: undefined };
  }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "User UUID", format: "uuid" }) }),
    response: { 200: UserModels.user, ...errorResponses },
    detail: {
      summary: "Get user by UUID",
      operationId: "usersGetByUuid",
      description: "Returns a user profile. Admins can access any user; other users can only access themselves.",
      tags: ["Users"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin or self",
    },
  });
