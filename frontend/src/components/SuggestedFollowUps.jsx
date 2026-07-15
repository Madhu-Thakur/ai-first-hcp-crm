import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Sparkles, Check, X, FileText } from 'lucide-react';
import { updateField } from '../store/interactionSlice';
import { fetchHistory } from '../store/hcpSlice';

export default function SuggestedFollowUps() {
  const dispatch = useDispatch();
  const currentDraft = useSelector((state) => state.interaction);
  
  // If the interaction has suggestions (either loaded or generated)
  const suggestions = currentDraft.suggested_follow_ups || [];

  const handleApply = async (suggestionId, text) => {
    try {
      // 1. Send update to API to set status to 'Applied'
      const response = await fetch(`http://localhost:8000/api/suggestions/${suggestionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Applied' })
      });

      if (response.ok) {
        // 2. Append the suggestion text to the follow_up_actions field
        const existing = currentDraft.follow_up_actions || '';
        const newActions = existing 
          ? `${existing}\n- ${text}`
          : `- ${text}`;
        
        dispatch(updateField({ field: 'follow_up_actions', value: newActions }));
        
        // Update local suggested list status
        const updatedSuggestions = suggestions.map(s => 
          s.id === suggestionId ? { ...s, status: 'Applied' } : s
        );
        dispatch(updateField({ field: 'suggested_follow_ups', value: updatedSuggestions }));
        dispatch(fetchHistory()); // refresh history to reflect changes
      }
    } catch (e) {
      console.error("Error applying suggestion:", e);
    }
  };

  const handleDismiss = async (suggestionId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/suggestions/${suggestionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Dismissed' })
      });

      if (response.ok) {
        const updatedSuggestions = suggestions.map(s => 
          s.id === suggestionId ? { ...s, status: 'Dismissed' } : s
        );
        dispatch(updateField({ field: 'suggested_follow_ups', value: updatedSuggestions }));
        dispatch(fetchHistory());
      }
    } catch (e) {
      console.error("Error dismissing suggestion:", e);
    }
  };

  const activeSuggestions = suggestions.filter(s => s.status === 'Pending');

  if (activeSuggestions.length === 0) {
    return null;
  }

  return (
    <div style={{
      marginTop: '20px',
      backgroundColor: 'rgba(99, 102, 241, 0.05)',
      border: '1px dashed var(--accent-primary)',
      padding: '16px',
      borderRadius: '12px',
    }}>
      <h4 style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.9rem',
        color: 'var(--text-primary)',
        marginBottom: '12px'
      }}>
        <Sparkles size={16} color="var(--accent-secondary)" />
        AI Suggested Follow-ups
      </h4>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {activeSuggestions.map((s) => (
          <div key={s.id} style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-tertiary)',
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            fontSize: '0.85rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, marginRight: '12px' }}>
              <FileText size={14} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
              <span style={{ color: 'var(--text-primary)' }}>{s.suggestion_text}</span>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
              <button
                onClick={() => handleApply(s.id, s.suggestion_text)}
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  color: 'var(--accent-success)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Check size={12} />
                Apply
              </button>
              <button
                onClick={() => handleDismiss(s.id)}
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  color: 'var(--accent-error)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <X size={12} />
                Dismiss
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
