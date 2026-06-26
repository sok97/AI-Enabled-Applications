export default function Sidebar({ activeTab, setActiveTab }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>Mantra4Change</h1>
        <p>PBL Intelligence & Grants</p>
      </div>

      <nav className="sidebar-nav">
        <button
          className={`sidebar-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <span className="nav-icon">📊</span>
          Monthly Review
        </button>
        <button
          className={`sidebar-nav-item ${activeTab === 'grants' ? 'active' : ''}`}
          onClick={() => setActiveTab('grants')}
        >
          <span className="nav-icon">📝</span>
          Grant Assistant
        </button>
      </nav>

      <div className="sidebar-footer">
        <p>Pre-Interview Assignment</p>
      </div>
    </aside>
  );
}
