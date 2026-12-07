export function ModulePage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-up w-full space-y-6 px-6 py-8 lg:px-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </header>
      {children ?? (
        <div className="rounded-2xl border border-dashed border-border bg-ink-raised p-10 text-center text-sm text-muted">
          Mock module — wire this page to live data next.
        </div>
      )}
    </div>
  );
}
