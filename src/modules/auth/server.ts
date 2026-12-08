import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { mongoClient, database } from "@/lib/mongodb";
import { sendAccountEmail } from "@/integrations/account-email";

import { accountValidation } from "./validation-plugin";
function createAuth() {
  const client = mongoClient();

  return betterAuth({
    plugins: [accountValidation],
    database: mongodbAdapter(database(), { client }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, url }) {
        try {
          await sendAccountEmail(
            user.email,
            "Reset your Make My Marriage password",
            `Open this link to choose a new password:\n\n${url}\n\nIf you did not request this change, you can ignore this email.`,
          );
        } catch {
          // Keep the public response identical for registered and unknown addresses.
          console.error("Unable to send password reset email.");
        }
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      async sendVerificationEmail({ user, url }) {
        await sendAccountEmail(
          user.email,
          "Verify your Make My Marriage email",
          `Welcome to Make My Marriage! Open this link to verify your email address:\n\n${url}`,
        );
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return (auth ??= createAuth());
}
