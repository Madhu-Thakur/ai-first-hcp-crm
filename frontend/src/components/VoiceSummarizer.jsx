import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Mic, CheckCircle, ShieldAlert, Sparkles } from 'lucide-react';
import { setDraft } from '../store/interactionSlice';

export default function VoiceSummarizer() {
  const dispatch = useDispatch();
  const currentDraft = useSelector((state) => state.interaction);
  
  const [consent, setConsent] = useState(false);
  const [voiceText, setVoiceText] = useState(
    "Spoke with Dr. Sarah Smith. We discussed the Phase III efficacy results for OncoBoost. The doctor was highly positive, requested the clinical PDF, and agreed to join the advisory board invite list."
  );
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSummarize = async () => {
    if (!consent) {
      alert("Please grant consent for voice processing first.");
      return;
    }

    setLoading(true);
    setStatus(null);
    try {
      const response = await fetch('http://localhost:8000/api/voice-summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          voice_note_text: voiceText,
          consent_granted: true,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to process voice note");
      }

      const data = await response.json();
      if (data.success && data.extracted_fields) {
        dispatch(setDraft(data.extracted_fields));
        // Set voice note summary field in state
        dispatch(setDraft({ voice_note_summary: data.summary }));
        setStatus({ success: true, message: "AI has successfully summarized the voice note and populated the form!" });
      } else {
        setStatus({ success: false, message: data.error || "Extraction failed." });
      }
    } catch (err) {
      setStatus({ success: false, message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      padding: '16px',
      borderRadius: '12px',
      border: '1px solid var(--border-color)',
      marginBottom: '20px'
    }}>
      <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '0.95rem' }}>
        <Mic size={18} color="var(--accent-secondary)" />
        Voice Note Simulation
      </h4>
      
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '12px' }}>
        Provide a simulated audio transcript below to test voice extraction:
      </p>

      <textarea
        value={voiceText}
        onChange={(e) => setVoiceText(e.target.value)}
        rows={3}
        placeholder="Say what happened in the interaction..."
        style={{
          backgroundColor: 'var(--bg-tertiary)',
          fontSize: '0.85rem',
          resize: 'vertical',
          marginBottom: '12px'
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <input
          id="consent-checkbox"
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          style={{ width: '16px', height: '16px', cursor: 'pointer' }}
        />
        <label htmlFor="consent-checkbox" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <ShieldAlert size={14} color="var(--accent-warning)" />
          Consent granted to transcribe & analyze voice recording.
        </label>
      </div>

      <button
        onClick={handleSummarize}
        disabled={loading}
        style={{
          width: '100%',
          backgroundColor: consent ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
          color: consent ? 'var(--text-primary)' : 'var(--text-muted)',
          padding: '10px',
          border: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          cursor: consent && !loading ? 'pointer' : 'not-allowed',
          opacity: loading ? 0.7 : 1
        }}
      >
        <Sparkles size={16} />
        {loading ? "Processing Audio Summary..." : "Summarize from Voice Note"}
      </button>

      {status && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          borderRadius: '6px',
          fontSize: '0.8rem',
          backgroundColor: status.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          border: `1px solid ${status.success ? 'var(--accent-success)' : 'var(--accent-error)'}`,
          color: status.success ? 'var(--accent-success)' : 'var(--accent-error)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px'
        }}>
          <CheckCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{status.message}</span>
        </div>
      )}
    </div>
  );
}
