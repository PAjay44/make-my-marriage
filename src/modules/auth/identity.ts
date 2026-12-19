import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./server";
export async function signedInUser() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  return session?.user.emailVerified ? session.user : null;
}
export async function requireUser() {
  const user = await signedInUser();
  if (!user) redirect("/login");
  return user;
}
