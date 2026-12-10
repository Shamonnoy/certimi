import AppLayout from "@/components/layout/AppLayout";
import TemplateGallery from "@/components/templates/TemplateGallery";

export const metadata = {
  title: "Templates — CerTimi",
  description: "Browse minimalist landscape and portrait certificate templates.",
};

export default function TemplatesPage() {
  return (
    <AppLayout
      title="Templates"
      subtitle="Select a landscape or portrait layout to customize in the editor"
    >
      <TemplateGallery />
    </AppLayout>
  );
}
