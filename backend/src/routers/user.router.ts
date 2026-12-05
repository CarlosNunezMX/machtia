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

const isRootUser = (email: string) => {
  const root = process.env["MACHTIA_ROOT"]?.trim().toLowerCase();
  return !!root && root === email.trim().toLowerCase();
};

const toPublicUser = <T extends { email: string }>(user: T) => ({
  ...user,
  password: undefined,
  isRoot: isRootUser(user.email),
});

export const UserRouter = new Elysia({ prefix: "/users", detail: { tags: ["Users"] } })
  .use(AuthMiddlewares(UserRepo))
  .get("/me", ({ user }) => toPublicUser(user), {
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
    return (await UserRepo.get({})).map(toPublicUser);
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
    return toPublicUser(u);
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
  })
  .delete("/:uuid", async ({ user, params }) => {
    if (user.type !== "Admin") throw new ForbiddenError("Only admins can remove users");
    const target = await UserRepo.getByUuid(params.uuid);
    if (isRootUser(target.email)) throw new ForbiddenError("The original admin account cannot be removed");
    await UserRepo.delete(target.uuid);
    return { ok: true };
  }, {
    hasSession: true,
    headers: AuthModels.authHeaders,
    params: t.Object({ uuid: t.String({ description: "User UUID", format: "uuid" }) }),
    response: { 200: SharedModels.ok, ...errorResponses },
    detail: {
      summary: "Remove user",
      operationId: "usersDelete",
      description: "Permanently removes a user account. The original admin account cannot be removed.",
      tags: ["Users"],
      security: [{ bearerAuth: [] }],
      "x-target-user": "Admin",
    },
  });
