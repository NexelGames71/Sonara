import { ID, Models } from "appwrite";
import { account } from "./appwrite";

/**
 * Auth helpers built on Appwrite's Account service. Each function
 * returns the Appwrite User model on success, or throws on failure
 * (the caller is expected to render the error).
 *
 * The session is stored in a secure HTTP-only cookie by Appwrite
 * automatically — we don't manage session tokens ourselves.
 */

export type AuthUser = Models.User<Models.Preferences>;

function isActiveSessionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const message = err.message.toLowerCase();
  return (
    message.includes("session is active") ||
    message.includes("session_already_exists")
  );
}

async function createSessionForCredentials(
  email: string,
  password: string
): Promise<AuthUser> {
  try {
    await account.createEmailPasswordSession(email, password);
  } catch (err) {
    if (!isActiveSessionError(err)) throw err;

    const current = await getCurrentUser();
    if (current?.email?.toLowerCase() === email.trim().toLowerCase()) {
      return current;
    }

    await signOut().catch(() => {});
    await account.createEmailPasswordSession(email, password);
  }
  return account.get();
}

/** Create a new account and immediately sign the user in. */
export async function signUp(
  email: string,
  password: string,
  name?: string
): Promise<AuthUser> {
  await account.create(ID.unique(), email, password, name);
  // The Appwrite convention is to create the account, then create a
  // session separately. Doing both in one call is what the docs show
  // for the "sign up then immediately use" flow.
  return createSessionForCredentials(email, password);
}

/** Sign in with email + password. */
export async function signIn(
  email: string,
  password: string
): Promise<AuthUser> {
  return createSessionForCredentials(email, password);
}

/** End the current session. */
/** Update the signed-in user's display name (Appwrite Account). */
export async function updateName(name: string): Promise<AuthUser> {
  return account.updateName(name.trim());
}

let cachedJwt: { token: string; expiresAt: number } | null = null;

export async function signOut(): Promise<void> {
  cachedJwt = null;
  await account.deleteSession("current");
}

/** Returns the current user, or null if there's no active session. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    return await account.get();
  } catch {
    // Appwrite throws when no session is active. We collapse that to
    // null so consumers don't need a try/catch.
    return null;
  }
}

/**
 * Create a short-lived Appwrite JWT for authenticating to the Sonara API.
 * Returns null when there is no session.
 */
export async function getApiJwt(): Promise<string | null> {
  const now = Date.now();
  if (cachedJwt && cachedJwt.expiresAt > now) {
    return cachedJwt.token;
  }

  try {
    const result = await account.createJWT({ duration: 3600 });
    const token =
      typeof result === "string"
        ? result
        : typeof result?.jwt === "string"
          ? result.jwt
          : null;
    if (!token || token.split(".").length !== 3) {
      console.error("Appwrite createJWT returned unexpected payload", result);
      return null;
    }
    // Cache the token for 5 minutes to prevent redundant Appwrite network round-trips
    // and enable backend JWT cache hits.
    cachedJwt = { token, expiresAt: now + 5 * 60 * 1000 };
    return token;
  } catch (err) {
    console.error("Appwrite createJWT failed", err);
    return null;
  }
}

/** Map an Appwrite error code to a human-readable message. */
export function authErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const message = err.message.toLowerCase();
    if (message.includes("user_already_exists") || message.includes("user already exists")) {
      return "An account with this email already exists.";
    }
    if (message.includes("invalid_credentials") || message.includes("invalid credentials")) {
      return "Wrong email or password.";
    }
    if (message.includes("user_not_found")) {
      return "No account found with that email.";
    }
    if (message.includes("password")) {
      return "Password must be at least 8 characters.";
    }
    if (message.includes("email")) {
      return "Please enter a valid email address.";
    }
    if (message.includes("rate_limit") || message.includes("rate limit")) {
      return "Too many attempts. Try again in a minute.";
    }
    if (isActiveSessionError(err)) {
      return "You are already signed in. Refresh the page to continue.";
    }
    if (message.includes("network") || message.includes("fetch")) {
      return "Couldn't reach the auth server. Check your connection.";
    }
    return err.message;
  }
  return "Something went wrong. Please try again.";
}
