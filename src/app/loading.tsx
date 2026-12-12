export default function Loading() {
  return (
    <main
      aria-label="جاري تحميل الصفحة"
      aria-busy="true"
      className="min-h-[calc(100dvh-4.5rem)] w-full px-3 py-5 sm:px-6 sm:py-8"
    >
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="h-7 w-40 max-w-[70%] animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-64 max-w-full animate-pulse rounded-md bg-slate-100" />
          </div>
          <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-slate-200" />
        </div>

        <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="space-y-3">
            <div className="h-6 w-2/3 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded-md bg-slate-100" />
            <div className="h-4 w-4/5 animate-pulse rounded-md bg-slate-100" />
            <div className="h-11 w-36 animate-pulse rounded-xl bg-orange-100" />
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <div className="h-10 w-10 animate-pulse rounded-xl bg-orange-50" />
              <div className="h-5 w-3/4 animate-pulse rounded-md bg-slate-200" />
              <div className="h-4 w-full animate-pulse rounded-md bg-slate-100" />
              <div className="h-4 w-2/3 animate-pulse rounded-md bg-slate-100" />
            </div>
          ))}
        </section>

        <section className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="h-5 w-1/3 animate-pulse rounded-md bg-slate-200" />
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex items-center gap-3 border-b border-slate-50 py-3 last:border-0">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-100" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-2/5 animate-pulse rounded-md bg-slate-200" />
                <div className="h-3 w-4/5 animate-pulse rounded-md bg-slate-100" />
              </div>
              <div className="h-8 w-16 shrink-0 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ))}
        </section>
      </div>
      <span className="sr-only">جاري تحميل المحتوى...</span>
    </main>
  );
}
