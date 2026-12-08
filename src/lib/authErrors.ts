import { ApiError } from "../api/apiClient";

export function friendlyAuthError(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }

  if (err instanceof TypeError) {
    return "Cannot reach the server. Make sure the FreshCart API is running.";
  }

  return "Something went wrong. Please try again.";
}
