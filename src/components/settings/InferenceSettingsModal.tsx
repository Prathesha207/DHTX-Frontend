import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface InferenceConfig {
  model1_frame_count: number;
  model1_pass_frames: number;
  model2_start_skip_frame: number;
  model2_frame_count: number;
  model2_pass_frames: number;
  socket_absent_frames: number;
  socket_loss_abort_frames: number;
  default_output_dir: string;
}

interface InferenceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

import { connectionManager } from '../../services/ConnectionManager';

const getApiBase = (): string => connectionManager.getApiBase();

export const InferenceSettingsModal: React.FC<InferenceSettingsModalProps> = ({ isOpen, onClose }) => {
  const [config, setConfig] = useState<InferenceConfig | null>(null);
  const [originalConfig, setOriginalConfig] = useState<InferenceConfig | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${getApiBase()}/settings/inference`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      setConfig(data);
      setOriginalConfig(data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setError(errMsg || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        fetchSettings();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, fetchSettings]);

  const handleRestoreDefaults = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${getApiBase()}/settings/inference/restore`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error(`Failed to restore defaults (${res.status})`);
      const data = await res.json();
      setConfig(data);
      setOriginalConfig(data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setError(errMsg || 'Failed to restore defaults');
    } finally {
      setSaving(false);
    }
  };

  const validate = (): string | null => {
    if (!config) return 'Config not loaded';

    const fields = [
      'model1_frame_count', 'model1_pass_frames', 
      'model2_frame_count', 'model2_pass_frames', 
      'socket_absent_frames', 'socket_loss_abort_frames'
    ] as const;

    // Check positive ints
    for (const field of fields) {
      if (config[field] <= 0 || !Number.isInteger(config[field])) {
        return `${field.replace(/_/g, ' ')} must be a positive integer > 0`;
      }
    }
    
    // Check skip ge 0
    if (config.model2_start_skip_frame < 0 || !Number.isInteger(config.model2_start_skip_frame)) {
      return 'Model 2 Start Skip Frame must be >= 0';
    }

    // Check pass <= count
    if (config.model1_pass_frames > config.model1_frame_count) {
      return 'Model 1 Pass Frames cannot exceed Frame Count';
    }
    if (config.model2_pass_frames > config.model2_frame_count) {
      return 'Model 2 Pass Frames cannot exceed Frame Count';
    }

    return null;
  };

  const handleSave = async () => {
    setError(null);
    if (!isDirty) {
      onClose();
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${getApiBase()}/settings/inference`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(config),
      });

      if (!res.ok) {
        let msg = `HTTP error ${res.status}`;
        try {
          const body = await res.json();
          if (body.detail) msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
        } catch {}
        throw new Error(msg);
      }

      // Refresh to ensure we have the exact backend state
      await fetchSettings();
      onClose();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      setError(errMsg || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: keyof InferenceConfig, value: string) => {
    if (!config) return;
    if (field === 'default_output_dir') {
      setConfig({ ...config, [field]: value });
      return;
    }
    const num = parseInt(value, 10);
    setConfig({ ...config, [field]: isNaN(num) ? 0 : num });
  };

  const isDirty = config && originalConfig && JSON.stringify(config) !== JSON.stringify(originalConfig);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="modal-backdrop fade show" style={{ zIndex: 1050 }}></div>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="modal fade show d-block"
            tabIndex={-1}
            style={{ zIndex: 1055 }}
          >
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content shadow-lg border-0">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">Inference Settings</h5>
                  <button type="button" className="btn-close" onClick={onClose} disabled={saving}></button>
                </div>
                
                <div className="modal-body position-relative p-4">
                  {loading && (
                    <div className="position-absolute top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center bg-body bg-opacity-75" style={{ zIndex: 10 }}>
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="alert alert-danger mb-4" role="alert">
                      <i className="ti ti-alert-triangle me-2"></i>
                      {error}
                    </div>
                  )}

                  {config && (
                    <div className="row g-4">
                      {/* MODEL 1 */}
                      <div className="col-12 col-md-6">
                        <div className="card h-100 rounded-3">
                          <div className="card-header py-3">
                            <h6 className="m-0 text-uppercase tracking-wide fw-bold text-primary">Model 1 — Socket Detection</h6>
                          </div>
                          <div className="card-body">
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Frame Count</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.model1_frame_count}
                                onChange={(e) => handleChange('model1_frame_count', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Pass Frame Count</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.model1_pass_frames}
                                onChange={(e) => handleChange('model1_pass_frames', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                            
                            <hr className="border-secondary my-4" />
                            <h6 className="text-secondary small text-uppercase mb-3">Socket Handling</h6>
                            
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Socket Absent Frames</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.socket_absent_frames}
                                onChange={(e) => handleChange('socket_absent_frames', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Loss Abort Frames</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.socket_loss_abort_frames}
                                onChange={(e) => handleChange('socket_loss_abort_frames', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* MODEL 2 */}
                      <div className="col-12 col-md-6">
                        <div className="card h-100 rounded-3">
                          <div className="card-header py-3">
                            <h6 className="m-0 text-uppercase tracking-wide fw-bold text-info">Model 2 — Tube Detection</h6>
                          </div>
                          <div className="card-body">
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Frame Count</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.model2_frame_count}
                                onChange={(e) => handleChange('model2_frame_count', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Pass Frame Count</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.model2_pass_frames}
                                onChange={(e) => handleChange('model2_pass_frames', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Start Skip Frame</label>
                              <input 
                                type="number" 
                                className="form-control"
                                value={config.model2_start_skip_frame}
                                onChange={(e) => handleChange('model2_start_skip_frame', e.target.value)}
                                disabled={saving}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* GLOBAL PATHS */}
                      <div className="col-12">
                        <div className="card rounded-3">
                          <div className="card-header py-3">
                            <h6 className="m-0 text-uppercase tracking-wide fw-bold text-success">Storage Paths</h6>
                          </div>
                          <div className="card-body">
                            <div className="mb-3">
                              <label className="form-label text-secondary small text-uppercase">Default Output Directory</label>
                              <div className="input-group input-group-flat shadow-sm rounded-3">
                                <input 
                                  type="text" 
                                  className="form-control px-3" 
                                  placeholder="outputs" 
                                  value={config.default_output_dir}
                                  onChange={(e) => handleChange('default_output_dir', e.target.value)}
                                  disabled={saving}
                                />
                                <span className="input-group-text p-0 border-start-0 bg-transparent">
                                  <button 
                                    className="btn btn-primary h-100 px-3 rounded-start-0 rounded-end-3"
                                    onClick={async () => {
                                      try {
                                        if (typeof window !== 'undefined' && !!(window as any).electron) {
                                          const result = await (window as any).electron.invoke('dialog:openDirectory');
                                          if (result && result.length > 0) {
                                            handleChange('default_output_dir', result[0]);
                                          }
                                        } else {
                                          const response = await fetch(`${getApiBase()}/settings/browse-directory`);
                                          if (response.ok) {
                                            const data = await response.json();
                                            handleChange('default_output_dir', data.path);
                                          }
                                        }
                                      } catch (e) {
                                        console.error('Failed to open directory dialog:', e);
                                      }
                                    }}
                                    type="button"
                                    disabled={saving}
                                  >
                                    Browse
                                  </button>
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="modal-footer bg-body-tertiary">
                  <button type="button" className="btn btn-outline-secondary me-auto" onClick={handleRestoreDefaults} disabled={saving || loading}>
                    Restore Defaults
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
                    Cancel
                  </button>
                  <button type="button" className="btn btn-primary px-4" onClick={handleSave} disabled={saving || loading}>
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default InferenceSettingsModal;
