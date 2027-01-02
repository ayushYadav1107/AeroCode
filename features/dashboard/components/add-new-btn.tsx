"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import TemplateSelectionModal from "@/features/dashboard/components/template-selection-modal";
import { createPlayground } from "@/features/playground/actions";

const AddNewButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const handleSubmit = async (data: Parameters<typeof createPlayground>[0]) => {
    try {
      const playground = await createPlayground(data);
      if (!playground?.id) throw new Error("The server did not return a playground");
      setIsModalOpen(false);
      router.push(`/playground/${playground.id}`);
    } catch (error) {
      console.error("Error creating playground:", error);
      toast.error("Could not create the playground. Please try again.");
    }
  };

  return (
    <>
      <Button variant="brand" size="lg" className="px-4" onClick={() => setIsModalOpen(true)}>
        <Plus />
        New playground
      </Button>
      <TemplateSelectionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </>
  );
};

export default AddNewButton;
