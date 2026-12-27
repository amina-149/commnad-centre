/** Shown instantly while the page renders; heights match the real content to avoid layout shift. */
export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading work register">
      <span className="skeleton" style={{ height: 36, width: "60%", marginBottom: 16 }} />
      <span className="skeleton" style={{ height: 48, width: "100%", marginBottom: 24 }} />
      {[0, 1, 2].map((i) => (
        <span key={i} className="skeleton" style={{ height: 72, width: "100%", marginBottom: 12 }} />
      ))}
    </main>
  );
}
