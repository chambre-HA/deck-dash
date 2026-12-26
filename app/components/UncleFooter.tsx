// Links back to this app's page on vibeuncle.com and to a few related apps
const RELATED = [
  { name: 'Chaos Chess', href: 'https://vibeuncle.com/apps/chaos-chess' },
  { name: 'Study Snack', href: 'https://vibeuncle.com/apps/study-snack' },
]

export function UncleFooter() {
  return (
    <nav aria-label="More from VibeUncle" className="px-4 pb-8 text-center text-sm leading-relaxed text-white/90">
      <a href="https://vibeuncle.com/apps/deck-dash" target="_blank" rel="noopener" className="underline underline-offset-2 hover:opacity-80">About Deck Dash</a>
      {' · More free apps: '}
      {RELATED.map((app, i) => (
        <span key={app.href}>
          {i > 0 && ', '}
          <a href={app.href} target="_blank" rel="noopener" className="underline underline-offset-2 hover:opacity-80">{app.name}</a>
        </span>
      ))}
    </nav>
  )
}
