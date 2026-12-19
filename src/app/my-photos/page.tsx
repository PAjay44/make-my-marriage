import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { assignedAlbums } from "@/modules/gallery/service";
import { TeamAlbumCard } from "@/components/gallery/team-album-card";
import { TeamScreen } from "@/components/team/team-screen";
import { teamWorkspaces } from "@/modules/workspace-access/service";
import { notFound } from "next/navigation";
type Props = { searchParams: Promise<{ wedding?: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading albums.</p>}>
      <Albums {...props} />
    </Suspense>
  );
}
async function Albums({ searchParams }: Props) {
  const user = await requireUser();
  const workspaces = await teamWorkspaces(user.id);
  const requested = (await searchParams).wedding;
  const id = requested ?? [...workspaces.keys()][0];
  if (requested && !workspaces.has(requested)) notFound();
  const albums = (await assignedAlbums(user.id)).filter(
    (album) => !id || album.weddingId === id,
  );
  const screen = (
    <main className="mx-auto max-w-6xl space-y-5 p-6 text-home-ink">
      <Link href="/weddings" className="text-sm underline">
        My workspaces
      </Link>
      <h1 className="home-heading">My Photo Albums</h1>
      {albums.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {albums.map((album) => (
            <TeamAlbumCard
              key={album.id}
              weddingId={album.weddingId}
              album={album}
            />
          ))}
        </div>
      ) : (
        <p className="text-home-muted">
          No photo albums are assigned to you yet.
        </p>
      )}
    </main>
  );
  return id ? (
    <TeamScreen user={user} weddingId={id} active="photos">
      {screen}
    </TeamScreen>
  ) : (
    screen
  );
}
