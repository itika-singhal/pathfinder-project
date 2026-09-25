import { useState, useRef, useEffect } from 'react';

const SUGGESTIONS = [
  "I want to become a data analyst, I'm a complete beginner",
  "I know some Python and want to move into machine learning",
  "I want to become a full stack web developer",
];

export default function ChatInterface({ messages, onSend, loading }) {
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    onSend(trimmed);
    setInput('');
  }

  return (
    <div className="chat-window">
      <div className="chat-messages" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="empty-state">
            <p>Tell me your learning goal to get started — for example, your target role, current skill level, or what you're curious about.</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg-row ${m.role}`}>
            <div className={`msg-avatar ${m.role}`}>{m.role === 'user' ? 'You' : 'PF'}</div>
            <div className="msg-bubble">{m.message}</div>
          </div>
        ))}
        {loading && (
          <div className="msg-row assistant">
            <div className="msg-avatar assistant">PF</div>
            <div className="msg-bubble">
              <div className="loading-dots"><span></span><span></span><span></span></div>
            </div>
          </div>
        )}
      </div>

      {messages.length === 0 && (
        <div className="suggestion-chips">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="chip" onClick={() => onSend(s)}>{s}</button>
          ))}
        </div>
      )}

      <form className="chat-input-bar" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Describe your learning goal..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" className="send-btn" disabled={loading || !input.trim()} aria-label="Send message">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M4 12L20 4L14 20L11 13L4 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none"/>
          </svg>
        </button>
      </form>
    </div>
  );
}
