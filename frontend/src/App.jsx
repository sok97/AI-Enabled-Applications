import { useState } from 'react';
import Sidebar from './components/Sidebar';
import MonthlyDashboard from './components/MonthlyDashboard';
import GrantAssistant from './components/GrantAssistant';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="app-layout">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="main-content">
        {activeTab === 'dashboard' && <MonthlyDashboard />}
        {activeTab === 'grants' && <GrantAssistant />}
      </main>
    </div>
  );
}

export default App;
