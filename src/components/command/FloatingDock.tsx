import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BarChart3, Home, KanbanSquare, MoreHorizontal, Receipt, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { visibleNav } from "@/components/shell/navItems";

interface Props {
  currentView: string;
  onNavigate: (view: string) => void;
  userRole: string;
  /** Views that currently have a tab open: shown as a small dot. */
  openViews?: Set<string>;
}

/** Compact primary-navigation dock. Neutral glass, tooltips for labels, a bar under the current page. */
export function FloatingDock({ currentView, onNavigate, userRole, openViews }: Props) {
  const items = visibleNav(userRole);
  const [shown, setShown] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const mobilePrimary = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "jobs", label: "Jobs", icon: KanbanSquare },
    { id: "invoices", label: "Invoices", icon: Receipt },
    { id: "reports", label: "Reports", icon: BarChart3 },
  ].filter((item) => item.id !== "reports" || items.some(({ id }) => id === "reports"));
  const moreItems = items.filter(({ id }) => !["dashboard", "jobs", "reports"].includes(id));
  const moreIsActive = !mobilePrimary.some(({ id }) => id === currentView);

  // Auto-hide: shows when the pointer nears the bottom edge, hides a moment after it leaves.
  // Touch screens and keyboard focus keep it visible.
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let timer: number | undefined;
    const hideSoon = () => { window.clearTimeout(timer); timer = window.setTimeout(() => {
      if (!navRef.current?.matches(":hover, :focus-within")) setShown(false);
    }, 1200); };
    const onMove = (e: PointerEvent) => {
      if (window.innerHeight - e.clientY < 96) { window.clearTimeout(timer); setShown(true); } else hideSoon();
    };
    hideSoon();
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("pointermove", onMove); };
  }, []);

  return (
    <>
      <TooltipProvider delayDuration={120}>
        <nav
          ref={navRef}
          aria-label="Main menu"
          data-shown={shown}
          onFocus={() => setShown(true)}
          className="floating-dock glass fixed inset-x-0 z-40 mx-auto hidden w-fit max-w-[calc(100vw-1rem)] items-center gap-1 overflow-x-auto rounded-2xl p-1.5 transition-[transform,opacity] duration-300 ease-out data-[shown=false]:pointer-events-none data-[shown=false]:translate-y-[calc(100%+1.5rem)] data-[shown=false]:opacity-0 motion-reduce:transition-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex"
        >
          {items.map(({ id, label, icon: Icon }) => {
            const current = currentView === id;
            return (
              <Tooltip key={id}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    data-dock-item
                    aria-label={label}
                    aria-current={current ? "page" : undefined}
                    onClick={() => onNavigate(id)}
                    className={cn(
                      "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted/40 text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:-translate-y-0.5 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                      current && "bg-primary/10 text-primary hover:bg-primary/15",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                    {current && <span aria-hidden className="absolute inset-x-2.5 bottom-0.5 h-0.5 rounded-full bg-primary" />}
                    {!current && openViews?.has(id) && <span aria-hidden className="absolute bottom-0.5 h-1 w-1 rounded-full bg-muted-foreground/70" />}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={10}>{label}</TooltipContent>
              </Tooltip>
            );
          })}
        </nav>
      </TooltipProvider>

      <nav aria-label="Mobile navigation" className={cn("mobile-bottom-nav glass fixed inset-x-2 z-40 grid items-stretch gap-1 rounded-2xl p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] md:hidden", mobilePrimary.length === 4 ? "grid-cols-5" : "grid-cols-4")}>
        {mobilePrimary.map(({ id, label, icon: Icon }) => {
          const current = currentView === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-current={current ? "page" : undefined}
              onClick={() => onNavigate(id)}
              className={cn(
                "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring",
                current && "bg-primary/10 text-primary",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          aria-label="More navigation options"
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
          className={cn(
            "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring",
            moreIsActive && "bg-primary/10 text-primary",
          )}
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden />
          <span>More</span>
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="right" className="flex h-dvh w-[min(22rem,88vw)] flex-col overflow-y-auto rounded-s-3xl p-4 pt-12">
          <SheetHeader className="text-start">
            <SheetTitle>More</SheetTitle>
            <SheetDescription>Additional JobFlow tools and account options.</SheetDescription>
          </SheetHeader>
          <nav aria-label="More navigation" className="mt-4 flex flex-col gap-1">
            {moreItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={currentView === id ? "page" : undefined}
                onClick={() => { onNavigate(id); setMoreOpen(false); }}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 text-start text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                  currentView === id && "bg-primary/10 text-primary",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              aria-current={currentView === "profile" ? "page" : undefined}
              onClick={() => { onNavigate("profile"); setMoreOpen(false); }}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-xl px-3 text-start text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                currentView === "profile" && "bg-primary/10 text-primary",
              )}
            >
              <UserRound className="h-5 w-5 shrink-0" aria-hidden />
              <span>Profile</span>
            </button>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
