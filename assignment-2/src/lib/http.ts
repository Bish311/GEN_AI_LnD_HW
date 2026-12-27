import mongoose from "mongoose";
import { HttpError, UpstreamError } from "./errors";
import { logError } from "./logger";

export function describeForLog(error: unknown): string {
  if (!(error instanceof Error)) return "a non-error value was thrown";
  // Database messages can carry hosts, credentials or the rejected input.
  if (error instanceof mongoose.Error || error.name.startsWith("Mongo")) return error.name;
  return error.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "[connection string]");
}

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

export async function handleRoute(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof HttpError) return errorResponse(error.status, error.message);
    if (error instanceof UpstreamError) {
      logError("upstream", describeForLog(error));
      return errorResponse(502, "The model service did not return a usable reply. Try again.");
    }
    logError("server", describeForLog(error));
    return errorResponse(500, "Something went wrong on the server.");
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
}
