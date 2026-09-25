const STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export default function RoadmapView({ roadmap, statusMap, onStatusChange }) {
  if (!roadmap) {
    return (
      <div className="empty-state">
        <p>No learning path yet. Head to the chat tab and tell PathFinder your goal.</p>
      </div>
    );
  }

  const { steps, totalHours, milestones = [] } = roadmap;
  const milestoneAfterStep = new Set(milestones.map(m => m.afterStep));

  return (
    <div>
      <div className="roadmap-header">
        <div>
          <h2 style={{ fontSize: 26, marginBottom: 6 }}>Your learning route</h2>
          <p style={{ color: 'var(--ink-soft)', fontSize: 14, margin: 0 }}>
            {steps.length} waypoints, resolved with prerequisites in order.
          </p>
        </div>
        <div className="roadmap-stats">
          <div className="stat-block">
            <span className="stat-value">{steps.length}</span>
            <span className="stat-label">Steps</span>
          </div>
          <div className="stat-block">
            <span className="stat-value">{totalHours}h</span>
            <span className="stat-label">Est. time</span>
          </div>
        </div>
      </div>

      <div className="trail">
        <div className="trail-line" />
        {steps.map((step) => {
          const status = (statusMap && statusMap[step.id]) || 'not_started';
          return (
            <div key={step.id}>
              <div className="trail-step">
                <div className={`waypoint ${status}`}>
                  {status === 'completed' ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M4 12L9 17L20 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  ) : step.order}
                </div>
                <div className={`step-card ${status === 'completed' ? 'completed' : ''}`}>
                  <div className="step-top">
                    <div>
                      <h3 className="step-title">{step.title}</h3>
                      <div className="step-meta">
                        <span className={`badge ${step.type}`}>{step.type}</span>
                        <span className="step-hours">{step.duration_hours}h &middot; {step.level}</span>
                      </div>
                    </div>
                  </div>
                  <p className="step-desc">{step.description}</p>
                  {step.reason && <div className="step-reason">{step.reason}</div>}
                  <div className="step-actions">
                    {['not_started', 'in_progress', 'completed'].map((s) => (
                      <button
                        key={s}
                        className={`step-btn ${status === s ? 'active' : ''}`}
                        onClick={() => onStatusChange(step.id, s)}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {milestoneAfterStep.has(step.order) && (
                <div className="milestone-flag">
                  Milestone reached &middot; {step.order} of {steps.length} steps complete
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
