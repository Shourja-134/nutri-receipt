import { notFound } from "next/navigation";
import WorkflowStudioClient from "@/components/workflow/WorkflowStudioClient";

export default function WorkflowStudioPage() {
  if (process.env.NEXT_PUBLIC_ENABLE_WORKFLOW_STUDIO !== "true") {
    notFound();
  }

  return <WorkflowStudioClient />;
}
