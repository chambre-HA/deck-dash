/** Full-page message for loading, missing and failed states. */
export function Notice({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      {title && <h1 className="display text-5xl">{title}</h1>}
      {children}
    </main>
  );
}
