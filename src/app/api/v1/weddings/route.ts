import { z } from "zod";
import { signedInUser } from "@/modules/auth/identity";
import { createWedding, WeddingConflict } from "@/modules/wedding/service";
import { weddingSchema } from "@/modules/wedding/schema";
export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return Response.json({ message: "Send JSON." }, { status: 415 });
  const user = await signedInUser();
  if (!user)
    return Response.json(
      { message: "Sign in to create your wedding." },
      { status: 401 },
    );
  const key = z.uuid().safeParse(request.headers.get("Idempotency-Key"));
  const data = weddingSchema.safeParse(await request.json().catch(() => null));
  if (!data.success || !key.success)
    return Response.json(
      {
        message:
          data.error?.issues[0]?.message ?? "Invalid request identifier.",
      },
      { status: 400 },
    );
  try {
    const id = await createWedding(user.id, key.data, data.data);
    return Response.json({ data: { id } }, { status: 201 });
  } catch (error) {
    if (error instanceof WeddingConflict)
      return Response.json(
        {
          message: error.message,
        },
        { status: 409 },
      );
    console.error("Wedding creation failed.");
    return Response.json(
      {
        message:
          "We couldn’t save your wedding. Your details are preserved. Please try again.",
      },
      { status: 503 },
    );
  }
}
