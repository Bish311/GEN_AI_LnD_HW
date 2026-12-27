import type { ReactNode } from "react";

export const summaryStyle = "cursor-pointer rounded-md py-2 text-sm font-medium";

type SplitPageProps = { headingId: string; title: string; side: ReactNode; children: ReactNode };

// Choosing and creating sit in the quiet column; the thing being read has the other.
export function SplitPage({ headingId, title, side, children }: SplitPageProps) {
  return (
    <div className="flex flex-1 flex-col md:grid md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-8 border-b px-4 pt-5 pb-6 md:border-r md:border-b-0">
        <h1 id={headingId} tabIndex={-1} className="rounded-md text-2xl font-medium md:text-[1.75rem] md:leading-tight">
          {title}
        </h1>
        {side}
      </div>
      <div className="min-w-0 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-[35rem] flex-col gap-10 wrap-anywhere">{children}</div>
      </div>
    </div>
  );
}
