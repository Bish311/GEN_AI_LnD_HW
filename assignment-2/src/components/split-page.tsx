import type { ReactNode } from "react";

export const summaryStyle = "cursor-pointer rounded-md py-2 text-sm font-medium";

type SplitPageProps = { headingId: string; title: string; side: ReactNode; children: ReactNode };

// Choosing and creating sit in the narrow column; the thing being read has the other.
export function SplitPage({ headingId, title, side, children }: SplitPageProps) {
  return (
    <div className="mx-auto w-full max-w-[70rem] px-3 py-5 sm:px-4 md:py-8">
      <h1 id={headingId} tabIndex={-1} className="w-fit rounded-md text-2xl font-semibold">
        {title}
      </h1>
      <div className="mt-4 flex flex-col gap-4 md:grid md:grid-cols-[17rem_minmax(0,1fr)] md:items-start lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="min-w-0">{side}</div>
        <div className="flex min-w-0 flex-col gap-4 wrap-anywhere">{children}</div>
      </div>
    </div>
  );
}
