/** Data-room pages share the constrained reading width and the story's grid backdrop; `/` is full-bleed. */
export default function DataLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-x-clip">
      <div aria-hidden className="stage-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px]">
        <span className="grid-run grid-run-h" style={{ top: "240px", animationDelay: "-2s" }} />
      </div>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">{children}</main>
    </div>
  );
}
