import { FirebaseError } from "firebase/app";
import { ApiError } from "../api/apiClient";

export function friendlyAuthError(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }

  if (err instanceof FirebaseError) {
    switch (err.code) {
      case "auth/configuration-not-found":
      case "auth/operation-not-allowed":
        return "Email/Password sign-in is not enabled yet in Firebase Console (Build → Authentication → Sign-in method).";
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/weak-password":
      case "auth/password-does-not-meet-requirements":
        return "Password does not meet requirements. Try adding an uppercase letter and symbol.";
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "Incorrect email or password.";
      case "auth/user-disabled":
        return "This account has been deactivated.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a moment and try again.";
      case "auth/network-request-failed":
        return "Network error. Check your internet connection and try again.";
      case "auth/invalid-api-key":
        return "Firebase API key is missing or invalid. Check your .env.local file.";
      default:
        return `Authentication error (${err.code}). Please try again.`;
    }
  }

  return "Something went wrong. Please try again.";
}
