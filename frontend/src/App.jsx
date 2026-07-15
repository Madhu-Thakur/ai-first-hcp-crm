import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Sparkles, ShieldCheck, Heart, History, Edit3, Calendar, Tag, FileText, ArrowRight
} from 'lucide-react';
import FormPanel from './components/FormPanel';
import ChatPanel from './components/ChatPanel';
import { fetchHistory } from './store/hcpSlice';
import { setDraft } from './store/interactionSlice';

export default function App() {
  const dispatch = useDispatch();
  
  // Select interaction history list
  const { history, historyStatus } = useSelector((state) => state.hcp);

  useEffect(() => {
    dispatch(fetchHistory());
  }, [dispatch]);

  const handleEditInteraction = (interaction) => {
    // Populate form slice state with selected past interaction details
    dispatch(setDraft(interaction));
    // Scroll window smoothly to form panel
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{
      maxWidth: '1280px',
      margin: '0 auto',
      padding: '24px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '24px'
    }}>
      {/* Header Banner */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(19, 26, 44, 0.6)',
        backdropFilter: 'blur(10px)',
        border: '1px solid var(--border-color)',
        padding: '16px 24px',
        borderRadius: '16px',
        boxShadow: 'var(--shadow-md)'
      }}>
        <div>
          <h1 style={{ 
            fontSize: '1.5rem', 
            fontWeight: 700, 
            background: 'linear-gradient(90deg, #6366F1, #06B6D4)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Sparkles color="var(--accent-secondary)" size={24} />
            AI-First CRM
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '2px' }}>
            HCP Module — Intelligent Log Interaction Portal
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--accent-success)' }}>
          <ShieldCheck size={16} />
          <span>HIPAA Compliant Session</span>
        </div>
      </header>

      {/* Main Grid Layout (Left: Form, Right: Chat Assistant) */}
      <main style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 0.8fr)',
        gap: '24px'
      }}>
        {/* Left Side: Structured Form */}
        <section>
          <FormPanel />
        </section>

        {/* Right Side: Chat Assistant */}
        <section style={{ height: '100%' }}>
          <ChatPanel />
        </section>
      </main>

      {/* Bottom Section: Past Logged Interactions History */}
      <section style={{
        backgroundColor: 'var(--bg-secondary)',
        padding: '24px',
        borderRadius: '16px',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.25rem', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <History size={22} color="var(--accent-secondary)" />
          Recent Interactions History
        </h2>

        {historyStatus === 'loading' && <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Loading history...</p>}
        {historyStatus === 'succeeded' && history.length === 0 && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
            No interactions logged yet. Fill out the form above or tell the AI assistant to log one!
          </p>
        )}

        {historyStatus === 'succeeded' && history.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {history.map((item) => (
              <div key={item.id} style={{
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '16px'
              }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  
                  {/* Doctor & Date Header */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                      ID {item.id} • HCP ID: {item.hcp_id}
                    </span>
                    <span style={{
                      backgroundColor: 'rgba(99, 102, 241, 0.1)',
                      color: 'var(--accent-primary)',
                      fontSize: '0.75rem',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontWeight: 500
                    }}>{item.interaction_type}</span>
                    
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                      <Calendar size={12} /> {item.date} {item.time}
                    </span>
                  </div>

                  {/* Discussion & Outcome Snippet */}
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    <strong>Topics:</strong> {item.topics_discussed || 'N/A'}
                  </div>
                  {item.outcomes && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <strong>Outcomes:</strong> {item.outcomes}
                    </div>
                  )}

                  {/* Sentiment and Materials tags */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {item.sentiment && (
                      <span style={{
                        backgroundColor: item.sentiment === 'Positive' ? 'rgba(16, 185, 129, 0.1)' : item.sentiment === 'Neutral' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        color: item.sentiment === 'Positive' ? 'var(--accent-success)' : item.sentiment === 'Neutral' ? 'var(--accent-warning)' : 'var(--accent-error)',
                        fontSize: '0.7rem',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <Tag size={10} />
                        Sentiment: {item.sentiment}
                      </span>
                    )}

                    {item.materials_shared && item.materials_shared.map((m, idx) => (
                      <span key={idx} style={{
                        backgroundColor: 'rgba(6, 182, 212, 0.1)',
                        color: 'var(--accent-secondary)',
                        fontSize: '0.7rem',
                        padding: '2px 6px',
                        borderRadius: '4px'
                      }}>
                        Sent: {m}
                      </span>
                    ))}
                  </div>

                </div>

                {/* Edit Button */}
                <button
                  onClick={() => handleEditInteraction(item)}
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--accent-secondary)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    alignSelf: 'center',
                    fontSize: '0.8rem'
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--bg-tertiary)'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'var(--bg-secondary)'}
                >
                  <Edit3 size={14} />
                  Edit / Load
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      
      {/* Footer copyright */}
      <footer style={{
        textAlign: 'center',
        padding: '24px 0',
        fontSize: '0.75rem',
        color: 'var(--text-muted)'
      }}>
        &copy; {new Date().getFullYear()} LifeScience Dynamics CRM. All rights reserved.
      </footer>
    </div>
  );
}
