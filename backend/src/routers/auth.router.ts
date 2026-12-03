import Elysia from "elysia";
import { AuthModels } from "../dto/auth.model";
import { SharedModels } from "@dto/shared";
import { authService } from "services/auth";

export const AuthRouter = new Elysia({ prefix: "/auth", detail: { tags: ["Auth"] } })
  .post("/signIn", ({ body }) => authService.login(body), {
    body: AuthModels.signIn,
    response: {
      200: AuthModels.authSuccess,
      400: SharedModels.httpError,
      401: SharedModels.httpError,
      404: SharedModels.httpError,
      500: SharedModels.httpError,
    },
    detail: {
      summary: "Sign in",
      operationId: "authSignIn",
      description: "Authenticates a user with email and password and returns a session token.",
      tags: ["Auth"],
      "x-target-user": "Public",
    },
  });
