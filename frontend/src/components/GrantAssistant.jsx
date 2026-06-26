import { useEffect, useState } from 'react';

export default function GrantAssistant() {
  const [filters, setFilters] = useState({ grant_id: '', month: '' });
  const [options, setOptions] = useState({ grants: [], months: [] });
  const [data, setData] = useState(null);
  const [report, setReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch filter options on mount
  useEffect(() => {
    fetch('/api/grants/filters')
      .then((res) => res.json())
      .then((json) => {
        setOptions(json);
        if (json.grants.length > 0) {
          setFilters((prev) => ({ ...prev, grant_id: json.grants[0].grant_id }));
        }
      })
      .catch((err) => console.error('Error fetching grant filters:', err));
  }, []);

  // Fetch facts when filters change
  useEffect(() => {
    if (!filters.grant_id) return;
    
    setLoading(true);
    setReport(null); // Clear report when facts change
    
    const query = new URLSearchParams(filters).toString();
    fetch(`/api/grants?${query}`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching grant data:', err);
        setLoading(false);
      });
  }, [filters]);

  const handleGenerate = () => {
    setGenerating(true);
    fetch('/api/grants/generate-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filters),
    })
      .then((res) => res.json())
      .then((json) => {
        setReport(json);
        setGenerating(false);
      })
      .catch((err) => {
        console.error('Error generating report:', err);
        setGenerating(false);
      });
  };

  const { finance = [], performance = [], evidence = [] } = data || {};

  return (
    <div className="grant-assistant-view animate-in">
      <div className="page-header">
        <h2>Grant Reporting Assistant</h2>
        <p>Generate review-ready grant reports from structured facts.</p>
      </div>

      <div className="filters-bar animate-in-delay-1">
        <div className="filter-group">
          <label>Grant Selection</label>
          <select 
            value={filters.grant_id} 
            onChange={(e) => setFilters({ ...filters, grant_id: e.target.value })}
          >
            {options.grants.map((g) => (
              <option key={g.grant_id} value={g.grant_id}>
                {g.grant_name} ({g.donor})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Reporting Month</label>
          <select 
            value={filters.month} 
            onChange={(e) => setFilters({ ...filters, month: e.target.value })}
          >
            <option value="">Latest / Cumulative</option>
            {options.months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginLeft: 'auto' }}>
          <button 
            className="generate-btn" 
            onClick={handleGenerate} 
            disabled={generating || loading || !filters.grant_id}
          >
            {generating ? 'Generating...' : '✨ Generate Report Narrative'}
          </button>
        </div>
      </div>

      <div className="grant-report-layout">
        {/* FACTS PANEL */}
        <div className="grant-facts-panel animate-in-delay-2">
          <h3 className="panel-title">
            <span className="panel-icon">📋</span> Structured Facts
          </h3>
          
          {loading ? (
            <div className="loading-container" style={{ padding: '2rem 0' }}>
              <div className="spinner" style={{ width: '24px', height: '24px' }}></div>
            </div>
          ) : (
            <>
              <div className="fact-section">
                <h4 className="fact-section-title">Finance Utilization</h4>
                {finance.length === 0 && <div className="fact-item"><span className="fact-label">No finance data</span></div>}
                {finance.map((f, i) => (
                  <div className="fact-item" key={i}>
                    <span className="fact-label">{f.budget_line}</span>
                    <span className="fact-value">
                      {f.cumulative_utilized_units} / {f.approved_budget_units} 
                      <span style={{ marginLeft: '8px', color: 'var(--text-muted)' }}>
                        ({(f.cumulative_utilization_rate * 100).toFixed(1)}%)
                      </span>
                    </span>
                  </div>
                ))}
              </div>

              <div className="fact-section">
                <h4 className="fact-section-title">Program Performance</h4>
                {performance.length === 0 && <div className="fact-item"><span className="fact-label">No performance data</span></div>}
                {performance.map((p, i) => (
                  <div className="fact-item" key={i}>
                    <span className="fact-label">{p.kpi_name}</span>
                    <span className="fact-value">
                      <span className={`risk-badge ${p.performance_flag === 'On Track' ? 'on-track' : 'at-risk'}`} style={{ marginRight: '8px' }}>
                        {p.performance_flag}
                      </span>
                      {(p.achievement_rate * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="fact-section">
                <h4 className="fact-section-title">Linked Evidence Assets</h4>
                {evidence.length === 0 && <div className="fact-item"><span className="fact-label">No evidence assets</span></div>}
                {evidence.map((e, i) => (
                  <div className="fact-item" key={i}>
                    <span className="fact-label">
                      <strong>[{e.evidence_type}]</strong> {e.title}
                    </span>
                    <span className="fact-value" style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-muted)' }}>
                      {e.district}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* NARRATIVE PANEL */}
        <div className="grant-narrative-panel animate-in-delay-3">
          <h3 className="panel-title">
            <span className="panel-icon">✍️</span> Generated Narrative
          </h3>

          {!report && !generating && (
            <div className="empty-state" style={{ padding: '3rem 0' }}>
              <div className="empty-icon">🤖</div>
              <p>Click "Generate Report Narrative" to build a review-ready summary based on the facts shown.</p>
            </div>
          )}

          {generating && (
            <div className="loading-container" style={{ padding: '3rem 0' }}>
              <div className="spinner"></div>
              <p>Assembling report using deterministic rules...</p>
            </div>
          )}

          {report && !generating && (
            <div className="generated-report animate-in">
              <div style={{ marginBottom: 'var(--space-xl)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Generated at {new Date(report.generatedAt).toLocaleString()} • Method: Rule-based
              </div>
              
              {report.sections.map((section, i) => (
                <div className="narrative-section" key={i}>
                  <h3>{section.heading}</h3>
                  <pre>{section.content}</pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
