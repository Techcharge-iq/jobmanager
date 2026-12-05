export function JobFlowMark({ className = "h-8 w-8", title = "JobFlow" }: { className?: string; title?: string }) {
  return <img src="/favicon.svg" alt={title} className={className} draggable={false} />;
}

export function JobFlowLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <JobFlowMark title="" />
      <span className="font-semibold">JobFlow</span>
    </span>
  );
}
