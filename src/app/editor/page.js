import EditorWorkspace from "@/components/editor/EditorWorkspace";

export const metadata = {
  title: "Certificate Editor — CerTimi",
  description: "Design certificate layouts and dynamic placeholders.",
};

export default async function EditorPage({ searchParams }) {
  const params = await searchParams;
  const templateId =
    typeof params?.template === "string" ? params.template : null;
  const projectId =
    typeof params?.project === "string" ? params.project : null;

  return (
    <EditorWorkspace
      key={`${templateId || ""}-${projectId || ""}`}
      initialTemplateId={templateId}
      initialProjectId={projectId}
    />
  );
}
