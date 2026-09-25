export default function Dashboard({ dashboard }) {
  if (!dashboard) {
    return (
      <div className="empty-state">
        <p>Your dashboard fills in once you have a learning path. Start a conversation in the chat tab.</p>
      </div>
    );
  }

  const { totalSteps, completedCount, inProgressCount, percentComplete, totalHours, nextRecommendedAction, steps } = dashboard;

  return (
    <div>
      <h2 style={{ fontSize: 26, marginBottom: 24 }}>Progress dashboard</h2>

      <div className="dash-grid">
        <div className="metric-card">
          <div className="metric-label">Completion</div>
          <div className="metric-value">{percentComplete}%</div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${percentComplete}%` }} />
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Steps done</div>
          <div className="metric-value">{completedCount}<span style={{ fontSize: 16, color: 'var(--ink-faint)' }}> / {totalSteps}</span></div>
        </div>
        <div className="metric-card">
          <div className="metric-label">In progress</div>
          <div className="metric-value">{inProgressCount}</div>
        </div>
      </div>

      {nextRecommendedAction && (
        <div className="next-action-card">
          <div>
            <div className="next-action-label">Next recommended action</div>
            <div className="next-action-title">{nextRecommendedAction.title}</div>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--gold)', whiteSpace: 'nowrap' }}>
            {nextRecommendedAction.duration_hours}h
          </div>
        </div>
      )}

      <div className="section-title">All steps</div>
      <div>
        {steps.map((s) => (
          <div className="dash-step-row" key={s.id}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--ink-faint)', width: 20 }}>{s.order}</span>
            <span className="dash-step-title">{s.title}</span>
            <span className={`status-pill ${s.status}`}>
              {s.status === 'not_started' ? 'Not started' : s.status === 'in_progress' ? 'In progress' : 'Completed'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
