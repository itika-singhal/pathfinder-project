import { useState, useEffect, useCallback } from 'react';
import BrandMark from './components/BrandMark.jsx';
import ChatInterface from './components/ChatInterface.jsx';
import RoadmapView from './components/RoadmapView.jsx';
import Dashboard from './components/Dashboard.jsx';
import { api } from './api.js';

export default function App() {
  const [learnerId, setLearnerId] = useState(null);
  const [tab, setTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [roadmap, setRoadmap] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [hasPath, setHasPath] = useState(false);

  // Init or restore learner session
  useEffect(() => {
    async function init() {
      const stored = localStorage.getItem('pf_learner_id');
      if (stored) {
        setLearnerId(stored);
        try {
          const history = await api.getChatHistory(stored);
          if (history.length > 0) {
            setMessages(history.map(h => ({ role: h.role, message: h.message })));
            setHasPath(true);
          }
          const rm = await api.getRoadmap(stored).catch(() => null);
          if (rm) setRoadmap(rm);
        } catch (e) {
          // ignore, fresh session will work
        }
      } else {
        const { learnerId: newId } = await api.createLearner('Learner');
        localStorage.setItem('pf_learner_id', newId);
        setLearnerId(newId);
      }
    }
    init();
  }, []);

  const refreshDashboard = useCallback(async (id) => {
    try {
      const d = await api.getDashboard(id);
      setDashboard(d);
    } catch (e) {
      // no roadmap yet
    }
  }, []);

  useEffect(() => {
    if (learnerId && hasPath) refreshDashboard(learnerId);
  }, [learnerId, hasPath, refreshDashboard]);

  async function handleSend(text) {
    if (!learnerId) return;
    setMessages(prev => [...prev, { role: 'user', message: text }]);
    setLoading(true);
    try {
      const res = await api.sendMessage(learnerId, text);
      setMessages(prev => [...prev, { role: 'assistant', message: res.reply }]);
      setRoadmap(res.roadmap);
      setHasPath(true);
      refreshDashboard(learnerId);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', message: "Sorry, something went wrong reaching the server. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(courseId, status) {
    await api.updateProgress(learnerId, courseId, status);
    const rm = await api.getRoadmap(learnerId);
    setRoadmap(rm);
    refreshDashboard(learnerId);
  }

  const statusMap = {};
  if (dashboard) {
    dashboard.steps.forEach(s => { statusMap[s.id] = s.status; });
  }

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="brand">
          <BrandMark />
          <span className="brand-name">PathFinder</span>
        </div>
        <div className="nav-tabs">
          <button className={`nav-tab ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>Chat</button>
          <button className={`nav-tab ${tab === 'roadmap' ? 'active' : ''}`} onClick={() => setTab('roadmap')} disabled={!hasPath}>Roadmap</button>
          <button className={`nav-tab ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')} disabled={!hasPath}>Dashboard</button>
        </div>
      </div>

      <div className="main-area">
        {tab === 'chat' && messages.length === 0 && (
          <div className="hero">
            <div className="hero-eyebrow">AI-powered learning route</div>
            <h1>Tell PathFinder where you want to go. It'll chart the way.</h1>
            <p>Describe your goal, current skill level and interests. PathFinder builds a personalized, sequenced learning path — and explains every recommendation.</p>
          </div>
        )}

        {tab === 'chat' && (
          <ChatInterface messages={messages} onSend={handleSend} loading={loading} />
        )}

        {tab === 'roadmap' && (
          <RoadmapView roadmap={roadmap} statusMap={statusMap} onStatusChange={handleStatusChange} />
        )}

        {tab === 'dashboard' && (
          <Dashboard dashboard={dashboard} />
        )}
      </div>
    </div>
  );
}
