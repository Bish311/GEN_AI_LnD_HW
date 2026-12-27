import { StudyPlanWorkspace } from "@/features/study-plan/components/study-plan-workspace";

export default function StudyPlanPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1
        id="study-plan-heading"
        tabIndex={-1}
        className="rounded-md text-2xl font-semibold focus-visible:outline-2 focus-visible:outline-ring"
      >
        Study plan
      </h1>
      <StudyPlanWorkspace />
    </div>
  );
}
