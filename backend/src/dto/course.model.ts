import { t } from "elysia";
import { Model2Types } from "./shared";
import { UserModels } from "./user";

const schedule = t.Object({
  uuid: t.Optional(t.String({ format: "uuid" })),
  courseUuid: t.Optional(t.String({ format: "uuid" })),
  start: t.String(),
  end: t.String(),
  weekdays: t.String(),
  classroom: t.String(),
});

const scheduleOut = t.Object({
  uuid: t.String(),
  courseUuid: t.String(),
  start: t.String(),
  end: t.String(),
  weekdays: t.String(),
  classroom: t.String(),
});

const course = t.Object({
  uuid: t.String({ format: "uuid" }),
  ownerUuid: t.String({ format: "uuid" }),
  name: t.String(),
  description: t.String(),
  openEnrollment: t.Boolean({ description: "Whether anyone can join by searching the course name" }),
  startDate: t.Date(),
  endDate: t.Date(),
  schedule: t.Array(scheduleOut),
});

const enrollment = t.Object({
  uuid: t.String(),
  userUuid: t.String(),
  courseUuid: t.String(),
  status: t.Boolean(),
  createdAt: t.Date(),
  updatedAt: t.Date(),
  user: t.Optional(UserModels.user),
});

export const CourseModels = {
  schedule,
  scheduleOut,
  schedules: t.Array(scheduleOut),
  create: t.Object({
    ownerUuid: t.Optional(t.String({ format: "uuid" })),
    name: t.String(),
    description: t.String(),
    openEnrollment: t.Optional(t.Boolean({ description: "Whether anyone can join by searching the course name" })),
    startDate: t.String(),
    endDate: t.String(),
    schedule: t.Array(schedule),
  }),
  update: t.Object({
    ownerUuid: t.Optional(t.String({ format: "uuid" })),
    name: t.String(),
    description: t.String(),
    openEnrollment: t.Optional(t.Boolean({ description: "Whether anyone can join by searching the course name" })),
    startDate: t.String(),
    endDate: t.String(),
    schedule: t.Array(schedule),
  }),
  course,
  courses: t.Array(course),
  enroll: t.Object({
    userUuid: t.String({ format: "uuid" }),
  }),
  enrollment,
  enrollments: t.Array(enrollment),
};

export type CourseModels = Model2Types<typeof CourseModels>;
