import { t, UnwrapSchema } from "elysia";

export type Model2Types<Entry> = {
  // @ts-ignore
  [k in keyof Entry]: UnwrapSchema<Entry[k]>;
};

export const SharedModels = {
  ok: t.Object({
    ok: t.Boolean(),
  }),
  httpError: t.Object({
    message: t.Unknown(),
    code: t.Number(),
  }),
};

export type SharedModels = Model2Types<typeof SharedModels>;
