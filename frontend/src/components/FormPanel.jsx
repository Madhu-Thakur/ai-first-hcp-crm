import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  User, Calendar, Clock, Users, BookOpen, Gift, Smile, 
  MessageSquareCode, FileText, CheckCircle, RotateCcw, Plus, Trash2, Search
} from 'lucide-react';
import { 
  updateField, addMaterial, removeMaterial, addSample, removeSample, resetForm, setDraft 
} from '../store/interactionSlice';
import { fetchHCPs, fetchHistory } from '../store/hcpSlice';
import VoiceSummarizer from './VoiceSummarizer';
import SuggestedFollowUps from './SuggestedFollowUps';

export default function FormPanel() {
  const dispatch = useDispatch();
  
  // Redux Selectors
  const currentDraft = useSelector((state) => state.interaction);
  const { hcps, status: hcpStatus } = useSelector((state) => state.hcp);
  
  // Local UI state
  const [materialInput, setMaterialInput] = useState('');
  const [sampleName, setSampleName] = useState('');
  const [sampleQty, setSampleQty] = useState(1);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  // Fetch HCP list on mount
  useEffect(() => {
    dispatch(fetchHCPs());
  }, [dispatch]);

  // Handle HCP select from search dropdown
  const handleSelectHCP = (hcp) => {
    dispatch(updateField({ field: 'hcp_id', value: hcp.id }));
    dispatch(updateField({ field: 'hcp_name', value: hcp.name }));
    setSearchTerm(hcp.name);
    setShowDropdown(false);
  };

  const handleAddMaterial = (e) => {
    e.preventDefault();
    if (materialInput.trim()) {
      dispatch(addMaterial(materialInput.trim()));
      setMaterialInput('');
    }
  };

  const handleAddSample = (e) => {
    e.preventDefault();
    if (sampleName.trim() && sampleQty > 0) {
      dispatch(addSample({ name: sampleName.trim(), quantity: sampleQty }));
      setSampleName('');
      setSampleQty(1);
    }
  };

  // Submit structured form to backend database
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentDraft.hcp_id) {
      alert("Please select a Healthcare Professional (HCP) first.");
      return;
    }

    setSubmitStatus({ loading: true });
    try {
      const isEditing = currentDraft.id !== null;
      const url = isEditing 
        ? `http://localhost:8000/api/interactions/${currentDraft.id}`
        : 'http://localhost:8000/api/interactions';
      
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(currentDraft),
      });

      if (!response.ok) {
        throw new Error("Failed to save interaction details.");
      }

      const data = await response.json();
      
      // Update form draft with returned data (includes suggestions & ID)
      dispatch(setDraft(data));
      
      setSubmitStatus({ 
        success: true, 
        message: isEditing 
          ? `Changes saved successfully to Interaction ID ${data.id}!` 
          : `Interaction logged successfully! Database ID: ${data.id}.` 
      });
      
      dispatch(fetchHistory()); // refresh history list
    } catch (err) {
      setSubmitStatus({ success: false, message: err.message });
    }
  };

  const handleReset = () => {
    dispatch(resetForm());
    setSearchTerm('');
    setSubmitStatus(null);
  };

  // Sync search input with Redux state if AI updates hcp_name
  useEffect(() => {
    if (currentDraft.hcp_name) {
      setSearchTerm(currentDraft.hcp_name);
    }
  }, [currentDraft.hcp_name]);

  const filteredHCPs = hcps.filter(h => 
    h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    h.specialty.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      padding: '24px',
      borderRadius: '16px',
      border: '1px solid var(--border-color)',
      boxShadow: 'var(--shadow-lg)'
    }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.25rem', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
        <FileText size={22} color="var(--accent-primary)" />
        Interaction Details
      </h2>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {/* HCP Search Auto-complete */}
        <div style={{ position: 'relative' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            <User size={14} /> HCP Name *
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search or select HCP..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowDropdown(true);
                if (!e.target.value) {
                  dispatch(updateField({ field: 'hcp_id', value: '' }));
                  dispatch(updateField({ field: 'hcp_name', value: '' }));
                }
              }}
              onFocus={() => setShowDropdown(true)}
              style={{ paddingLeft: '36px' }}
            />
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          </div>
          
          {showDropdown && searchTerm && filteredHCPs.length > 0 && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              marginTop: '4px',
              zIndex: 10,
              maxHeight: '180px',
              overflowY: 'auto',
              boxShadow: 'var(--shadow-lg)'
            }}>
              {filteredHCPs.map((hcp) => (
                <div
                  key={hcp.id}
                  onClick={() => handleSelectHCP(hcp)}
                  style={{
                    padding: '8px 12px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(99, 102, 241, 0.1)'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                >
                  <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{hcp.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{hcp.specialty} • {hcp.organization}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Interaction Type, Date, Time */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Interaction Type</label>
            <select
              value={currentDraft.interaction_type}
              onChange={(e) => dispatch(updateField({ field: 'interaction_type', value: e.target.value }))}
            >
              <option value="Meeting">Meeting</option>
              <option value="Call">Call</option>
              <option value="Email">Email</option>
              <option value="Webcast">Webcast</option>
              <option value="Advisory Board">Advisory Board</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                <Calendar size={12} /> Date
              </label>
              <input
                type="date"
                value={currentDraft.date}
                onChange={(e) => dispatch(updateField({ field: 'date', value: e.target.value }))}
                style={{ padding: '8px 6px' }}
              />
            </div>
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                <Clock size={12} /> Time
              </label>
              <input
                type="time"
                value={currentDraft.time}
                onChange={(e) => dispatch(updateField({ field: 'time', value: e.target.value }))}
                style={{ padding: '8px 6px' }}
              />
            </div>
          </div>
        </div>

        {/* Attendees */}
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            <Users size={14} /> Attendees
          </label>
          <input
            type="text"
            placeholder="Enter names separated by commas..."
            value={currentDraft.attendees}
            onChange={(e) => dispatch(updateField({ field: 'attendees', value: e.target.value }))}
          />
        </div>

        {/* Topics Discussed */}
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Topics Discussed</label>
          <textarea
            rows={3}
            placeholder="Enter discussion points, clinical studies, or products detailed..."
            value={currentDraft.topics_discussed}
            onChange={(e) => dispatch(updateField({ field: 'topics_discussed', value: e.target.value }))}
          />
        </div>

        {/* Voice Recording Integration */}
        <VoiceSummarizer />

        {/* Materials Shared Section */}
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            <BookOpen size={14} /> Materials Shared / Sent
          </label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input
              type="text"
              placeholder="e.g. OncoBoost Phase III PDF"
              value={materialInput}
              onChange={(e) => setMaterialInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddMaterial(e); }}
            />
            <button
              type="button"
              onClick={handleAddMaterial}
              style={{
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                padding: '8px 12px',
                color: 'var(--accent-secondary)'
              }}
              onMouseEnter={(e) => e.target.style.borderColor = 'var(--accent-secondary)'}
              onMouseLeave={(e) => e.target.style.borderColor = 'var(--border-color)'}
            >
              <Plus size={16} />
            </button>
          </div>
          
          {currentDraft.materials_shared.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {currentDraft.materials_shared.map((material, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.75rem'
                }}>
                  <span>{material}</span>
                  <X 
                    size={12} 
                    style={{ cursor: 'pointer', color: 'var(--accent-error)' }} 
                    onClick={() => dispatch(removeMaterial(material))}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Samples Distributed Section */}
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            <Gift size={14} /> Samples Distributed
          </label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input
              type="text"
              placeholder="Sample Name"
              value={sampleName}
              onChange={(e) => setSampleName(e.target.value)}
              style={{ flex: 2 }}
            />
            <input
              type="number"
              min={1}
              placeholder="Qty"
              value={sampleQty}
              onChange={(e) => setSampleQty(parseInt(e.target.value) || 1)}
              style={{ flex: 1 }}
            />
            <button
              type="button"
              onClick={handleAddSample}
              style={{
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                padding: '8px 12px',
                color: 'var(--accent-secondary)'
              }}
            >
              <Plus size={16} />
            </button>
          </div>

          {currentDraft.samples_distributed.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {currentDraft.samples_distributed.map((sample, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: 'var(--bg-tertiary)',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  border: '1px solid var(--border-color)'
                }}>
                  <span>{sample.name} (Qty: {sample.quantity})</span>
                  <Trash2 
                    size={12} 
                    style={{ cursor: 'pointer', color: 'var(--accent-error)' }} 
                    onClick={() => dispatch(removeSample(sample.name))}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sentiment Radio Options */}
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            <Smile size={14} /> Observed/Inferred HCP Sentiment
          </label>
          <div style={{ display: 'flex', gap: '16px' }}>
            {['Positive', 'Neutral', 'Negative'].map((s) => (
              <label key={s} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.85rem',
                cursor: 'pointer',
                color: currentDraft.sentiment === s ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}>
                <input
                  type="radio"
                  name="sentiment"
                  value={s}
                  checked={currentDraft.sentiment === s}
                  onChange={(e) => dispatch(updateField({ field: 'sentiment', value: e.target.value }))}
                  style={{
                    width: '14px',
                    height: '14px',
                    accentColor: s === 'Positive' ? 'var(--accent-success)' : s === 'Neutral' ? 'var(--accent-warning)' : 'var(--accent-error)'
                  }}
                />
                {s}
              </label>
            ))}
          </div>
        </div>

        {/* Outcomes */}
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Outcomes</label>
          <textarea
            rows={2}
            placeholder="Key outcomes or agreements..."
            value={currentDraft.outcomes}
            onChange={(e) => dispatch(updateField({ field: 'outcomes', value: e.target.value }))}
          />
        </div>

        {/* Follow-up Actions */}
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Follow-up Actions</label>
          <textarea
            rows={2}
            placeholder="Enter next steps or tasks..."
            value={currentDraft.follow_up_actions}
            onChange={(e) => dispatch(updateField({ field: 'follow_up_actions', value: e.target.value }))}
          />
        </div>

        {/* Dynamic AI Suggested Follow ups */}
        <SuggestedFollowUps />

        {/* Submit Status Notification */}
        {submitStatus && !submitStatus.loading && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '0.85rem',
            backgroundColor: submitStatus.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            border: `1px solid ${submitStatus.success ? 'var(--accent-success)' : 'var(--accent-error)'}`,
            color: submitStatus.success ? 'var(--accent-success)' : 'var(--accent-error)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle size={16} />
            <span>{submitStatus.message}</span>
          </div>
        )}

        {/* Log Action Buttons */}
        <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
          <button
            type="submit"
            disabled={submitStatus?.loading}
            style={{
              flex: 2,
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-primary)',
              padding: '12px',
              fontSize: '0.9rem',
              fontWeight: 600,
              boxShadow: 'var(--shadow-glow)',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--accent-primary-hover)'}
            onMouseLeave={(e) => e.target.style.backgroundColor = 'var(--accent-primary)'}
          >
            {submitStatus?.loading ? "Saving to Database..." : currentDraft.id ? "Update Logged Record" : "Log Interaction"}
          </button>
          
          <button
            type="button"
            onClick={handleReset}
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              padding: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
            onMouseEnter={(e) => e.target.style.color = 'var(--text-primary)'}
            onMouseLeave={(e) => e.target.style.color = 'var(--text-secondary)'}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>

      </form>
    </div>
  );
}
