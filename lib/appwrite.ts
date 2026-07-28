import { Client, Account, Databases } from "appwrite";

/**
 * Appwrite client setup. All values come from public env vars (the
 * NEXT_PUBLIC_ prefix is required for client-side access in Next.js).
 * No secrets, project IDs, or endpoints are hardcoded in this file —
 * configure them in .env.local (gitignored) and mirror the keys in
 * .env.example for new contributors.
 *
 * If the env vars are missing, we throw at module load. Better to
 * fail loudly at startup than to silently ping the wrong project.
 */
const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;

if (!endpoint) {
  throw new Error(
    "NEXT_PUBLIC_APPWRITE_ENDPOINT is not set. Add it to .env.local."
  );
}
if (!projectId) {
  throw new Error(
    "NEXT_PUBLIC_APPWRITE_PROJECT_ID is not set. Add it to .env.local."
  );
}

const client = new Client()
  .setEndpoint(endpoint)
  .setProject(projectId);

const account = new Account(client);
const databases = new Databases(client);

export const PROJECT_NAME =
  process.env.NEXT_PUBLIC_APPWRITE_PROJECT_NAME || "Sonara";

export { client, account, databases };
