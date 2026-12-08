import { z } from "zod";
import { signedInUser } from "@/modules/auth/identity";
import { weddingSchema } from "@/modules/wedding/schema";
import { editWedding, WeddingConflict } from "@/modules/wedding/service";
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/v1/weddings/[id]">,
) {
  const user = await signedInUser();
  if (!user)
    return Response.json(
      { message: "Sign in to edit your wedding." },
      { status: 401 },
    );
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return Response.json({ message: "Send JSON." }, { status: 415 });
  const data = weddingSchema
    .extend({ version: z.number().int().nonnegative() })
    .safeParse(await request.json().catch(() => null));
  if (!data.success)
    return Response.json(
      { message: data.error.issues[0].message },
      { status: 400 },
    );
  const { id } = await params;
  try {
    if (!(await editWedding(user.id, id, data.data.version, data.data)))
      return Response.json(
        { message: "Wedding unavailable." },
        { status: 404 },
      );
    return Response.json({ data: { id } });
  } catch (error) {
    if (error instanceof WeddingConflict)
      return Response.json({ message: error.message }, { status: 409 });
    console.error("Wedding update failed.");
    return Response.json(
      { message: "Unable to save. Please try again." },
      { status: 503 },
    );
  }
}
