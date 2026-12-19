import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { assignedAlbums } from "@/modules/gallery/service";
export default function Page() {
  return (
    <Suspense fallback={<p className="p-6">Loading albums.</p>}>
      <Albums />
    </Suspense>
  );
}
async function Albums() {
  const user = await requireUser();
  const albums = await assignedAlbums(user.id);
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-6 text-home-ink">
      <Link href="/weddings" className="text-sm underline">
        My workspaces
      </Link>
      <h1 className="home-heading">My Photo Albums</h1>
      {albums.length ? (
        <ul className="space-y-3">
          {albums.map((album) => (
            <li key={album.id}>
              <Link
                href={"/event-photos/" + album.id}
                className="block rounded-xl border border-home-line bg-home-paper p-5 font-home-display text-2xl"
              >
                {album.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-home-muted">
          No photo albums are assigned to you yet.
        </p>
      )}
    </main>
  );
}
