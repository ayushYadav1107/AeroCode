import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import AddNewButton from "@/features/dashboard/components/add-new-btn";
import AddRepo from "@/features/dashboard/components/add-repo";
import ProjectTable from "@/features/dashboard/components/project-table";
import {
  deleteProjectById,
  duplicateProjectById,
  editProjectById,
  getAllPlaygroundForUser,
} from "@/features/playground/actions";

export const metadata: Metadata = { title: "Playgrounds" };

export default async function PlaygroundsPage() {
  const playgrounds = (await getAllPlaygroundForUser()) ?? [];

  return (
    <>
      <PageHeader title="Playgrounds">
        A full editor with a terminal, live preview and AI help, for building things instead of fixing them.
      </PageHeader>

      <div className="mb-8 flex flex-wrap gap-3">
        <AddNewButton />
        <AddRepo />
      </div>

      {playgrounds.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-semibold">No playgrounds yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Start from a template such as React or Express, or open a public GitHub repository.
          </p>
        </div>
      ) : (
        <ProjectTable
          projects={playgrounds}
          onDeleteProject={deleteProjectById}
          onUpdateProject={editProjectById}
          onDuplicateProject={duplicateProjectById}
        />
      )}
    </>
  );
}
