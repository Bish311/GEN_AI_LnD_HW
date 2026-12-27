import { InterviewWorkspace } from "@/features/interview/components/interview-workspace";

export default function InterviewPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 id="interview-heading" tabIndex={-1} className="text-2xl font-semibold">
        Interview prep
      </h1>
      <InterviewWorkspace />
    </div>
  );
}
