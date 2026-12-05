import { useCallback, useMemo, useState } from "react";
import { FileText, PencilLine, Search } from "lucide-react";
import type { Job } from "@/pages/Index";
import { PageHeader } from "@/components/shell/PageHeader";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatOmaniRial } from "@/utils/currency";

type InvoiceQueue = "ready" | "invoiced";
const READY_STATUSES = new Set(["completed", "finished"]);

interface Props {
  jobs: Job[];
  onOpenJob: (job: Job) => void;
  onQuickInvoice: (jobId?: string | null) => void;
}

export function InvoiceWorkspace({ jobs, onOpenJob, onQuickInvoice }: Props) {
  const [queue, setQueue] = useState<InvoiceQueue>("ready");
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("all");

  const branches = useMemo(
    () => [...new Set(jobs.map((job) => job.branch).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b)),
    [jobs],
  );
  const readyJobs = useMemo(() => jobs.filter((job) => READY_STATUSES.has(job.status)), [jobs]);
  const invoicedJobs = useMemo(() => jobs.filter((job) => job.status === "invoiced"), [jobs]);
  const filterJobs = useCallback((list: Job[]) => {
    const needle = query.trim().toLowerCase();
    return list.filter((job) => {
      const branchMatches = branch === "all" || job.branch === branch;
      const searchText = `${job.jobOrderNumber} ${job.title} ${job.customer} ${job.invoiceNumber ?? ""} ${job.branch ?? ""}`.toLowerCase();
      return branchMatches && (!needle || searchText.includes(needle));
    });
  }, [branch, query]);
  const visibleReady = useMemo(() => filterJobs(readyJobs), [filterJobs, readyJobs]);
  const visibleInvoiced = useMemo(() => filterJobs(invoicedJobs), [filterJobs, invoicedJobs]);

  const renderJobs = (list: Job[], emptyMessage: string) => list.length === 0 ? (
    <div className="rounded-2xl border border-dashed bg-card/70 px-4 py-10 text-center text-sm text-muted-foreground">{emptyMessage}</div>
  ) : (
    <ul className="grid min-w-0 gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {list.map((job) => (
        <li key={job.id} className="min-w-0 rounded-2xl border bg-card/80 p-3 shadow-sm sm:p-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold">{job.jobOrderNumber}</span>
                <StatusBadge status={job.status} />
              </div>
              <p className="mt-1 truncate text-sm font-medium">{job.title}</p>
              <p className="truncate text-xs text-muted-foreground">{job.customer} · {job.branch || "No branch"}</p>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t pt-3 text-xs">
            <div className="min-w-0">
              <dt className="text-muted-foreground">Invoice number</dt>
              <dd className="mt-0.5 truncate font-mono font-medium">{job.invoiceNumber || "Not entered"}</dd>
            </div>
            <div className="min-w-0 text-end">
              <dt className="text-muted-foreground">Value</dt>
              <dd className="mt-0.5 truncate font-semibold tabular-nums">{formatOmaniRial(Number(job.totalValue) || 0)}</dd>
            </div>
          </dl>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" className="min-h-10" onClick={() => onOpenJob(job)}>Open job</Button>
            <Button type="button" className="min-h-10 gap-1.5" onClick={() => onQuickInvoice(job.id)}>
              <PencilLine className="h-4 w-4" aria-hidden />Update invoice
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="workspace-page w-full space-y-4 sm:space-y-6">
      <PageHeader title="Invoices" />
      <header className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Invoices</h1>
        <p className="text-sm text-muted-foreground">Invoice lists are based on job workflow status and saved invoice numbers. Payment status is not tracked here.</p>
      </header>

      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)]">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search invoice, job, or customer" aria-label="Search invoices" className="h-11 ps-9" />
        </div>
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="h-11" aria-label="Filter invoices by branch">
            <SelectValue placeholder="All branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All branches</SelectItem>
            {branches.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Tabs value={queue} onValueChange={(value) => setQueue(value as InvoiceQueue)} className="space-y-4">
        <TabsList aria-label="Invoice workflow" className="grid h-11 w-full grid-cols-2 sm:w-[min(100%,28rem)]">
          <TabsTrigger value="ready" className="h-9">Ready to invoice <span className="ms-1 rounded-full bg-muted px-1.5 text-[10px]">{readyJobs.length}</span></TabsTrigger>
          <TabsTrigger value="invoiced" className="h-9">Invoiced <span className="ms-1 rounded-full bg-muted px-1.5 text-[10px]">{invoicedJobs.length}</span></TabsTrigger>
        </TabsList>
        <TabsContent value="ready" className="mt-0">
          {renderJobs(visibleReady, "No jobs are ready to invoice with these filters.")}
        </TabsContent>
        <TabsContent value="invoiced" className="mt-0">
          {renderJobs(visibleInvoiced, "No invoiced jobs match these filters.")}
        </TabsContent>
      </Tabs>
    </div>
  );
}
