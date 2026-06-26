import { useEffect, useState } from 'react';
import Filters from './Filters';

export default function MonthlyDashboard() {
  const [filters, setFilters] = useState({ month: '', district: '', block: '' });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams(filters).toString();
    fetch(`/api/pbl?${query}`)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching dashboard data:', err);
        setLoading(false);
      });
  }, [filters]);

  if (loading && !data) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading intelligence...</p>
      </div>
    );
  }

  const { summary, riskDistribution, districtBreakdown } = data;
  const s = summary || {};

  // Helper for trend logic
  const getTrendIcon = (value, target) => {
    if (value >= target) return <span className="kpi-trend up">↑ On Track</span>;
    if (value >= target * 0.8) return <span className="kpi-trend neutral">→ Stable</span>;
    return <span className="kpi-trend down">↓ Needs Focus</span>;
  };

  const getRiskClass = (status) => {
    return status.toLowerCase().replace(' ', '-');
  };

  return (
    <div className="dashboard-view animate-in">
      <div className="page-header">
        <h2>Monthly Program Review</h2>
        <p>Monitor project-based learning implementation across geographies.</p>
      </div>

      <Filters filters={filters} onFilterChange={setFilters} />

      {/* KPI GRID */}
      <div className="kpi-grid">
        <div className="kpi-card animate-in-delay-1">
          <div className="kpi-label">Total Schools</div>
          <div className="kpi-value">{s.total_schools?.toLocaleString() || 0}</div>
          <div className="kpi-sub">
            {s.schools_conducting?.toLocaleString() || 0} conducting PBL (
            {((s.schools_conducting / s.total_schools) * 100 || 0).toFixed(1)}%)
          </div>
        </div>

        <div className="kpi-card animate-in-delay-2">
          <div className="kpi-label">Evidence Submitted</div>
          <div className="kpi-value">
            {((s.schools_with_evidence / s.schools_conducting) * 100 || 0).toFixed(1)}%
          </div>
          <div className="kpi-sub">
            {s.schools_with_evidence?.toLocaleString() || 0} / {s.schools_conducting?.toLocaleString() || 0} schools
          </div>
        </div>

        <div className="kpi-card animate-in-delay-3">
          <div className="kpi-label">Total Enrollment</div>
          <div className="kpi-value">{s.total_enrollment?.toLocaleString() || 0}</div>
          <div className="kpi-sub">Across Classes 6-8</div>
        </div>

        <div className="kpi-card animate-in-delay-4">
          <div className="kpi-label">Avg Attendance Rate</div>
          <div className="kpi-value">{(s.avg_attendance_rate * 100 || 0).toFixed(1)}%</div>
          {getTrendIcon(s.avg_attendance_rate, 0.75)}
        </div>
      </div>

      {/* RISK DISTRIBUTION BAR */}
      <div className="data-section animate-in-delay-5">
        <div className="data-section-header">
          <h3 className="data-section-title">Deterministic Risk & Gap Engine</h3>
        </div>
        
        <div className="risk-distribution">
          <div className="risk-bar-container">
            {riskDistribution?.map((r) => {
              const percentage = (r.count / s.total_schools) * 100;
              return percentage > 0 ? (
                <div
                  key={r.risk_status}
                  className={`risk-bar-segment ${getRiskClass(r.risk_status)}`}
                  style={{ flexBasis: `${percentage}%` }}
                  title={`${r.risk_status}: ${percentage.toFixed(1)}%`}
                >
                  {percentage > 5 ? `${percentage.toFixed(1)}%` : ''}
                </div>
              ) : null;
            })}
          </div>
          <div className="risk-legend">
            <div className="risk-legend-item">
              <div className="risk-legend-dot" style={{ background: 'var(--status-on-track)' }}></div>
              On Track (≥ 75%)
            </div>
            <div className="risk-legend-item">
              <div className="risk-legend-dot" style={{ background: 'var(--status-behind)' }}></div>
              Behind (60% - 75%)
            </div>
            <div className="risk-legend-item">
              <div className="risk-legend-dot" style={{ background: 'var(--status-at-risk)' }}></div>
              At Risk (35% - 60%)
            </div>
            <div className="risk-legend-item">
              <div className="risk-legend-dot" style={{ background: 'var(--status-critical)' }}></div>
              Critical (&lt; 35%)
            </div>
          </div>
        </div>
      </div>

      {/* DISTRICT BREAKDOWN */}
      <div className="data-section animate-in-delay-6">
        <div className="data-section-header">
          <h3 className="data-section-title">Geography Performance</h3>
        </div>
        
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>District</th>
                <th>Total Schools</th>
                <th>Participating</th>
                <th>Avg Attendance</th>
                <th>Risk Profile (Schools)</th>
              </tr>
            </thead>
            <tbody>
              {districtBreakdown?.map((d) => (
                <tr key={d.district}>
                  <td>{d.district}</td>
                  <td>{d.total_schools}</td>
                  <td>{((d.schools_conducting / d.total_schools) * 100).toFixed(1)}%</td>
                  <td>{(d.avg_attendance_rate * 100).toFixed(1)}%</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {d.on_track > 0 && <span className="risk-badge on-track">{d.on_track}</span>}
                      {d.behind > 0 && <span className="risk-badge behind">{d.behind}</span>}
                      {d.at_risk > 0 && <span className="risk-badge at-risk">{d.at_risk}</span>}
                      {d.critical > 0 && <span className="risk-badge critical">{d.critical}</span>}
                    </div>
                  </td>
                </tr>
              ))}
              {districtBreakdown?.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center' }}>No data available for selected filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
