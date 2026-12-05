const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("machtia_token");
}

export function setToken(token: string) {
  localStorage.setItem("machtia_token", token);
}

export function clearToken() {
  localStorage.removeItem("machtia_token");
}

export type ApiError = { message?: unknown; code?: number; status?: number };

const statusMessages: Record<number, string> = {
  400: "The request could not be completed. Check the submitted information.",
  401: "Your session may have expired. Please sign in again.",
  403: "You don’t have permission to perform this action.",
  404: "The requested resource could not be found.",
  409: "This request conflicts with the current data.",
  422: "Some submitted information is invalid. Check the form and try again.",
};

function fallbackErrorMessage(status?: number): string {
  if (status && statusMessages[status]) return statusMessages[status];
  if (status !== undefined && status >= 500) return "Something went wrong on the server. Please try again.";
  return "The request could not be completed. Please try again.";
}

function extractErrorMessage(value: unknown, depth = 0): string | undefined {
  if (depth > 4) return undefined;
  if (typeof value === "string") {
    const message = value.trim();
    if (!message || message.startsWith("<")) return undefined;
    return message;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const message = extractErrorMessage(item, depth + 1);
      if (message) return message;
    }
    return undefined;
  }
  if (!value || typeof value !== "object") return undefined;

  const record = value as Record<string, unknown>;
  for (const key of ["message", "detail", "response", "error", "value", "errors"]) {
    const message = extractErrorMessage(record[key], depth + 1);
    if (message) return message;
  }
  return undefined;
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly payload?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

function createApiRequestError(status: number, payload: unknown): ApiRequestError {
  const extracted = extractErrorMessage(payload);
  const message = extracted && !/^internal server error\.?$/i.test(extracted)
    ? extracted
    : fallbackErrorMessage(status);
  return new ApiRequestError(message, status, payload);
}

export type ApiUser = {
  uuid: string;
  email: string;
  type: "Admin" | "Teacher" | "Student";
  name: string;
  organizationId?: string;
  isRoot?: boolean;
};

export type CourseSchedule = {
  uuid: string;
  courseUuid: string;
  start: string;
  end: string;
  weekdays: string;
  classroom: string;
};

export type Course = {
  uuid: string;
  ownerUuid: string;
  name: string;
  description: string;
  openEnrollment: boolean;
  startDate: string;
  endDate: string;
  schedule: CourseSchedule[];
};

export type CourseEnrollment = {
  uuid: string;
  userUuid: string;
  courseUuid: string;
  status: boolean;
  createdAt: string;
  updatedAt: string;
  user?: ApiUser;
};

export type Attachment = {
  uuid: string;
  ownerUuid: string;
  courseUuid: string;
  assignmentUuid: string;
  file: string;
  name: string;
  mime: string;
  createdAt?: string;
  submissionUuid?: string | null;
};

export type Assignment = {
  uuid: string;
  courseUuid: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  dueAt: string | null;
  lateSubmissionsAllowed: boolean;
  attachments: Attachment[];
};

export type Submission = {
  uuid: string;
  ownerUuid: string;
  courseUuid: string;
  assignmentUuid: string;
  createdAt: string;
  updatedAt: string;
  grade?: number | null;
  attachments: Attachment[];
};

export function errorMessage(err: unknown): string {
  if (err instanceof ApiRequestError) return err.message;
  if (err instanceof Error) return err.message || "The request could not be completed. Please try again.";
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const apiError = err as ApiError;
    const status = apiError.status ?? apiError.code;
    const message = extractErrorMessage(err);
    if (message && !/^internal server error\.?$/i.test(message)) return message;
    return fallbackErrorMessage(status);
  }
  return "The request could not be completed. Please try again.";
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  const data = await readResponseBody(res);
  if (!res.ok) throw createApiRequestError(res.status, data);
  if (data === undefined) return null as T;
  if (typeof data === "string") throw new Error("The server returned an invalid response.");
  return data as T;
}

export const api = {
  auth: {
    signIn: (body: { email: string; password: string; keepSigned: boolean }) =>
      request<{ token: string; expiration: number }>("/auth/signIn", { method: "POST", body: JSON.stringify(body) }),
  },
  users: {
    me: () => request<ApiUser>("/users/me"),
    get: (uuid: string) => request<ApiUser>(`/users/${uuid}`),
    list: () => request<ApiUser[]>("/users"),
    create: (body: { email: string; name: string; password: string; type?: "Admin" | "Teacher" | "Student"; organizationId?: string }) =>
      request<ApiUser>("/users", { method: "POST", body: JSON.stringify(body) }),
    delete: (uuid: string) => request<{ ok: boolean }>(`/users/${uuid}`, { method: "DELETE" }),
  },
  courses: {
    list: () => request<Course[]>("/courses"),
    search: (query: string) => request<Course[]>(`/courses/search?q=${encodeURIComponent(query)}`),
    get: (uuid: string) => request<Course>(`/courses/${uuid}`),
    schedule: (uuid: string) => request<CourseSchedule[]>(`/courses/${uuid}/schedule`),
    create: (body: {
      ownerUuid?: string;
      name: string;
      description: string;
      openEnrollment?: boolean;
      startDate: string;
      endDate: string;
      schedule: Array<{ start: string; end: string; weekdays: string; classroom: string }>;
    }) => request<Course>("/courses", { method: "POST", body: JSON.stringify(body) }),
    update: (
      uuid: string,
      body: {
        ownerUuid?: string;
        name: string;
        description: string;
        openEnrollment?: boolean;
        startDate: string;
        endDate: string;
        schedule: Array<{ uuid?: string; courseUuid?: string; start: string; end: string; weekdays: string; classroom: string }>;
      },
    ) => request<Course>(`/courses/${uuid}`, { method: "PUT", body: JSON.stringify(body) }),
    delete: (uuid: string) => request<{ ok: boolean }>(`/courses/${uuid}`, { method: "DELETE" }),
    enrollments: (uuid: string) => request<CourseEnrollment[]>(`/courses/${uuid}/enrollments`),
    enroll: (uuid: string, userUuid: string) =>
      request<CourseEnrollment>(`/courses/${uuid}/enrollments`, {
        method: "POST",
        body: JSON.stringify({ userUuid }),
      }),
    unenroll: (uuid: string, userUuid: string) =>
      request<{ ok: boolean }>(`/courses/${uuid}/enrollments/${userUuid}`, {
        method: "DELETE",
      }),
  },
  assignments: {
    get: (uuid: string) => request<Assignment>(`/assignments/${uuid}`),
    byCourse: (courseUuid: string) => request<Assignment[]>(`/assignments/course/${courseUuid}`),
    unsubmitted: () => request<Assignment[]>("/assignments/unsubmitted"),
    create: (body: {
      courseUuid: string;
      title: string;
      body: string;
      dueAt: string | null;
      lateSubmissionsAllowed: boolean;
    }) => request<Assignment>("/assignments", { method: "POST", body: JSON.stringify(body) }),
    update: (
      uuid: string,
      body: {
        title?: string;
        body?: string;
        dueAt?: string | null;
        lateSubmissionsAllowed?: boolean;
      },
    ) => request<Assignment>(`/assignments/${uuid}`, { method: "PUT", body: JSON.stringify(body) }),
    delete: (uuid: string) => request<{ ok: boolean }>(`/assignments/${uuid}`, { method: "DELETE" }),
  },
  attachments: {
    upload: (courseUuid: string, assignmentUuid: string, file: File) => {
      const fd = new FormData();
      fd.append("courseUuid", courseUuid);
      fd.append("assignmentUuid", assignmentUuid);
      fd.append("file", file);
      return request<Attachment>("/attachments", { method: "POST", body: fd });
    },
    delete: (uuid: string) => request<{ ok: boolean }>(`/attachments/${uuid}`, { method: "DELETE" }),
  },
  submissions: {
    all: () => request<Submission[]>("/submissions"),
    byCourse: (courseUuid: string) => request<Submission[]>(`/submissions/course/${courseUuid}`),
    byAssignment: (assignmentUuid: string) => request<Submission[]>(`/submissions/assignment/${assignmentUuid}`),
    byUser: (userUuid: string) => request<Submission[]>(`/submissions/user/${userUuid}`),
    get: (uuid: string) => request<Submission>(`/submissions/${uuid}`),
    create: (body: { assignmentUuid: string }) =>
      request<Submission>("/submissions", { method: "POST", body: JSON.stringify(body) }),
    grade: (uuid: string, body: { grade: number | null }) =>
      request<Submission>(`/submissions/${uuid}`, { method: "PUT", body: JSON.stringify(body) }),
    uploadFile: (uuid: string, file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return request<Submission>(`/submissions/${uuid}/files`, { method: "POST", body: fd });
    },
    delete: (uuid: string) => request<{ ok: boolean }>(`/submissions/${uuid}`, { method: "DELETE" }),
    deleteFile: (fileUuid: string) => request<{ ok: boolean }>(`/submissions/files/${fileUuid}`, { method: "DELETE" }),
  },
};

export async function downloadAttachment(uuid: string, name: string) {
  const token = getToken();
  const res = await fetch(`${API_URL}/attachments/${uuid}/file`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw createApiRequestError(res.status, await readResponseBody(res));
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
