import brandBanner from "@/assets/jobflow-brand-loader.png.asset.json";

/** Full-screen branded loader shown after sign-in while the session and job data load. */
export function BrandLoader({ message = "Preparing your workspace…" }: { message?: string }) {
  return (
    <div role="status" aria-label="Loading JobFlow" className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white">
      <img
        src={brandBanner.url}
        alt="JobFlow — Smarter Workflow. Greater Productivity."
        className="w-[min(640px,88vw)] animate-pulse select-none [animation-duration:2.4s]"
        draggable={false}
      />
      <div className="mt-2 h-1 w-48 overflow-hidden rounded-full bg-violet-100">
        <div className="brand-loader-bar h-full w-1/3 rounded-full bg-gradient-to-r from-violet-600 to-orange-400" />
      </div>
      <p className="mt-3 text-sm text-slate-500">{message}</p>
    </div>
  );
}
