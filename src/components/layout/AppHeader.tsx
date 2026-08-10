export function AppHeader() {
  return (
    <div className="app-header">
      <div className="app-header__title">
        <h1>GridTrace</h1>
        <span className="app-header__badge">Water Network Outage Simulator</span>
      </div>
      <p className="app-header__subtitle">
        Click a pipe or junction to simulate a break, close valves to isolate
        it, and watch the outage boundary recompute in real time. The trace
        is a hand-implemented BFS over a graph model — not a wrapped Esri
        widget.
      </p>
    </div>
  )
}
