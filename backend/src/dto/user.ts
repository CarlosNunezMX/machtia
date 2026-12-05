import { t } from "elysia";
import { Model2Types } from "./shared";

export const UserModels = {
  user: t.Object({
    uuid: t.String({ description: "User uuid", format: "uuid" }),
    email: t.String({ description: "User email", format: "email" }),
    type: t.Union([t.Literal("Admin"), t.Literal("Teacher"), t.Literal("Student")], { description: "User type" }),
    name: t.String({ description: "User display name" }),
    organizationId: t.Optional(t.String({ description: "Organization internal user id" })),
    isRoot: t.Optional(t.Boolean({ description: "Whether this is the original (seeded) admin account" })),
  }),
  users: t.Array(t.Object({
    uuid: t.String({ description: "User uuid", format: "uuid" }),
    email: t.String({ description: "User email", format: "email" }),
    type: t.Union([t.Literal("Admin"), t.Literal("Teacher"), t.Literal("Student")], { description: "User type" }),
    name: t.String({ description: "User display name" }),
    organizationId: t.Optional(t.String({ description: "Organization internal user id" })),
    isRoot: t.Optional(t.Boolean({ description: "Whether this is the original (seeded) admin account" })),
  })),
  create: t.Object({
    email: t.String({ format: "email" }),
    name: t.String(),
    password: t.String({ minLength: 8 }),
    type: t.Optional(t.Union([t.Literal("Admin"), t.Literal("Teacher"), t.Literal("Student")])),
    organizationId: t.Optional(t.String()),
  }),
};

export type UserModels = Model2Types<typeof UserModels>;
