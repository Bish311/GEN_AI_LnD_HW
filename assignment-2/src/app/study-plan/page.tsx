import { StudyPlanWorkspace } from "@/features/study-plan/components/study-plan-workspace";

export default function StudyPlanPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold">Study plan</h1>
      <StudyPlanWorkspace />
    </div>
  );
}
