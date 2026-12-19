import { getAuth } from "@/modules/auth/server";

function handleAuth(request: Request) {
  return getAuth().handler(request);
}

export { handleAuth as GET, handleAuth as POST };
