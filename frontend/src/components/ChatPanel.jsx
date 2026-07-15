import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  Send, Sparkles, Terminal, ChevronDown, ChevronUp, Bot, RefreshCw, HelpCircle 
} from 'lucide-react';
import { sendMessageToAgent, clearChat } from '../store/chatSlice';

export default function ChatPanel() {
  const dispatch = useDispatch();
  
  // Redux Selectors
  const { messages, logs, loading } = useSelector((state) => state.chat);
  const currentDraft = useSelector((state) => state.interaction);

  // Local UI state
  const [input, setInput] = useState('');
  const [showLogs, setShowLogs] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll chat to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = (e) => {
    e.preventDefault();
    if (input.trim() && !loading) {
      dispatch(sendMessageToAgent({
        messageText: input.trim(),
        currentDraft,
        hcpContextId: currentDraft.hcp_id
      }));
      setInput('');
    }
  };

  // Quick prompt suggestions
  const quickPrompts = [
    { label: "Search Sarah Smith", prompt: "Search for Dr. Sarah Smith" },
    { label: "Log Call: Dr. Sharma", prompt: "Spoke with Dr. Sharma, neutral sentiment, discussed efficacy of OncoBoost" },
    { label: "Send Brochure", prompt: "Send Product brochure to doctor" },
    { label: "Schedule Meeting", prompt: "Schedule follow-up meeting in 2 weeks" }
  ];

  const handleQuickPrompt = (promptText) => {
    if (!loading) {
      dispatch(sendMessageToAgent({
        messageText: promptText,
        currentDraft,
        hcpContextId: currentDraft.hcp_id
      }));
    }
  };

  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      padding: '24px',
      borderRadius: '16px',
      border: '1px solid var(--border-color)',
      boxShadow: 'var(--shadow-lg)',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minHeight: '650px'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '12px',
        marginBottom: '16px'
      }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.25rem' }}>
          <Sparkles size={22} color="var(--accent-secondary)" />
          AI Copilot Assistant
        </h2>
        <button
          onClick={() => dispatch(clearChat())}
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            border: '1px solid var(--border-color)',
            padding: '4px 8px',
            borderRadius: '6px'
          }}
          onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
          onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
        >
          Clear Chat
        </button>
      </div>

      {/* Messages Workspace */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        marginBottom: '16px',
        paddingRight: '8px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        maxHeight: '400px'
      }}>
        {messages.map((m, idx) => {
          const isAssistant = m.role === 'assistant';
          return (
            <div
              key={idx}
              style={{
                alignSelf: isAssistant ? 'flex-start' : 'flex-end',
                maxWidth: '85%',
                backgroundColor: isAssistant ? 'var(--bg-tertiary)' : 'var(--accent-primary)',
                color: 'var(--text-primary)',
                padding: '12px 16px',
                borderRadius: isAssistant ? '12px 12px 12px 4px' : '12px 12px 4px 12px',
                border: isAssistant ? '1px solid var(--border-color)' : 'none',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', fontSize: '0.75rem', color: isAssistant ? 'var(--accent-secondary)' : 'rgba(255,255,255,0.7)' }}>
                {isAssistant ? <Bot size={14} /> : null}
                <span>{isAssistant ? "AI Agent" : "Field Representative"}</span>
              </div>
              <p style={{ fontSize: '0.875rem', whiteSpace: 'pre-line', lineHeight: '1.4' }}>{m.content}</p>
            </div>
          );
        })}
        {loading && (
          <div style={{
            alignSelf: 'flex-start',
            backgroundColor: 'var(--bg-tertiary)',
            padding: '12px 16px',
            borderRadius: '12px 12px 12px 4px',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <RefreshCw size={14} className="spin" style={{ animation: 'spin 1.5s linear infinite', color: 'var(--accent-secondary)' }} />
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AI Agent executing graph tools...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
          <HelpCircle size={12} />
          <span>Click to test quick actions:</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {quickPrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleQuickPrompt(p.prompt)}
              disabled={loading}
              style={{
                fontSize: '0.75rem',
                backgroundColor: 'var(--bg-tertiary)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
                padding: '6px 10px',
                borderRadius: '6px',
                opacity: loading ? 0.6 : 1
              }}
              onMouseEnter={(e) => { if (!loading) e.target.style.borderColor = 'var(--accent-secondary)'; }}
              onMouseLeave={(e) => { if (!loading) e.target.style.borderColor = 'var(--border-color)'; }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Collapsible LangGraph Tools Log Execution Trace */}
      {logs.length > 0 && (
        <div style={{
          backgroundColor: '#0F172A',
          border: '1px solid #1E293B',
          borderRadius: '8px',
          marginBottom: '16px'
        }}>
          <button
            onClick={() => setShowLogs(!showLogs)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              fontSize: '0.8rem',
              color: '#38BDF8',
              fontFamily: 'monospace'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Terminal size={14} />
              LangGraph Execution Logs ({logs.length} events)
            </span>
            {showLogs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          
          {showLogs && (
            <div style={{
              padding: '12px',
              borderTop: '1px solid #1E293B',
              maxHeight: '150px',
              overflowY: 'auto',
              fontSize: '0.75rem',
              fontFamily: 'Consolas, Monaco, monospace',
              color: '#F1F5F9',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}>
              {logs.map((log, idx) => (
                <div key={idx} style={{
                  color: log.includes('Executing') ? '#E2E8F0' : log.includes('returned') ? '#34D399' : '#94A3B8',
                  borderLeft: `2px solid ${log.includes('Executing') ? 'var(--accent-primary)' : 'var(--accent-success)'}`,
                  paddingLeft: '8px'
                }}>
                  {log}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Input Message Form */}
      <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
        <input
          type="text"
          placeholder="Describe interaction..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          style={{
            backgroundColor: 'var(--bg-tertiary)',
            flex: 1
          }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--text-primary)',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: loading || !input.trim() ? 0.6 : 1,
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer'
          }}
        >
          <Send size={16} />
        </button>
      </form>

      {/* Animation spinner style rule */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
