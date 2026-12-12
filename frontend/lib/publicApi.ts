import { api } from "./api";
import type { AnswerValue, Form, FormResponse } from "./types";

/** Calls a respondent's browser makes. None of them need (or send) a login. */
export interface ResponsePayload {
  answers: Record<string, AnswerValue>;
  reached: string[];
  vars: Record<string, number | string>;
  hidden: Record<string, string>;
  lang: string;
  device: "desktop" | "mobile";
  startedAt: number;
  completed?: boolean;
  endingId?: string;
}

export const publicApi = {
  form: (key: string) => api.get<Form>(`/public/forms/${encodeURIComponent(key)}`, false),
  view: (key: string) => api.post(`/public/forms/${encodeURIComponent(key)}/view`, undefined, false),
  saveResponse: (key: string, id: string, body: ResponsePayload) =>
    api.put<{ ok: boolean; completed: boolean }>(`/public/forms/${encodeURIComponent(key)}/responses/${id}`, body, { auth: false }),
  report: (key: string) =>
    api.get<{ form: Form; responses: FormResponse[] }>(`/public/report/${encodeURIComponent(key)}`, false),
};
