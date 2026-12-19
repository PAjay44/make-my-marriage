import type { BetterAuthPlugin } from "better-auth";
import {
  nameError,
  emailError,
  passwordError,
  confirmationError,
} from "./validation";

const routes = new Set([
  "/sign-up/email",
  "/sign-in/email",
  "/request-password-reset",
  "/reset-password",
  "/change-password",
  "/set-password",
]);

export const accountValidation = {
  id: "account-validation",
  async onRequest(request, context) {
    const path = new URL(request.url).pathname
      .slice(new URL(context.baseURL).pathname.length)
      .replace(/\/$/, "");
    if (request.method !== "POST" || !routes.has(path)) return;

    const media = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    const encoded = media === "application/x-www-form-urlencoded";
    if (!encoded && media !== "application/json")
      return {
        response: Response.json(
          { message: "Unsupported content type." },
          { status: 415 },
        ),
      };
    let body: Record<string, unknown>;
    try {
      body = encoded
        ? Object.fromEntries(new URLSearchParams(await request.text()))
        : await request.json();
      if (!body || typeof body !== "object" || Array.isArray(body))
        throw new Error();
    } catch {
      return {
        response: Response.json(
          { message: "Invalid request body." },
          { status: 400 },
        ),
      };
    }

    const signup = path === "/sign-up/email";
    let error: string | undefined;
    if (signup) {
      error = nameError(body.name);
      if (typeof body.name === "string") body.name = body.name.trim();
    }
    if (
      signup ||
      path === "/sign-in/email" ||
      path === "/request-password-reset"
    ) {
      error ??= emailError(body.email);
      if (typeof body.email === "string") body.email = body.email.trim();
    }
    if (
      signup ||
      path === "/reset-password" ||
      path === "/change-password" ||
      path === "/set-password"
    ) {
      const password = signup ? body.password : body.newPassword;
      error ??= passwordError(password);
      if (signup || path === "/reset-password")
        error ??= confirmationError(password, body.confirmation);
      delete body.confirmation;
    }
    if (error)
      return {
        response: Response.json(
          { code: "INVALID_INPUT", message: error },
          { status: 400 },
        ),
      };
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    return {
      request: new Request(request.url, {
        method: request.method,
        headers,
        signal: request.signal,
        body: encoded
          ? new URLSearchParams(body as Record<string, string>).toString()
          : JSON.stringify(body),
      }),
    };
  },
} satisfies BetterAuthPlugin;
