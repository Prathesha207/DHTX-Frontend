'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { connectionManager, BackendSettings, ServerProfile } from '../../services/ConnectionManager';

export default function SetupPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<BackendSettings>({
    ip: '127.0.0.1',
    port: 8000,
    https: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discovered, setDiscovered] = useState<ServerProfile[]>([]);
  const [discovering, setDiscovering] = useState(false);

  useEffect(() => {
    setSettings(connectionManager.getSettings());
  }, []);

  const handleConnect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    
    await connectionManager.saveSettings(settings);
    const isHealthy = await connectionManager.checkHealth();
    
    setLoading(false);
    if (isHealthy) {
      router.push('/dashboard');
    } else {
      setError('Cannot connect to the GPU backend at ' + connectionManager.getApiBase() + '. Please verify the server is running and accessible.');
    }
  };

  const handleDiscover = async () => {
    setDiscovering(true);
    try {
      const servers = await connectionManager.discoverServers();
      setDiscovered(servers);
      if (servers.length === 0) {
        setError('No servers discovered on the local network.');
      }
    } catch (e) {
      setError('Discovery failed.');
    } finally {
      setDiscovering(false);
    }
  };

  const handleSelectServer = (server: ServerProfile) => {
    setSettings({
      ip: server.ip,
      port: server.port,
      https: false,
    });
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-dark text-white">
      <div className="card bg-secondary border-0 shadow-lg" style={{ maxWidth: '500px', width: '100%' }}>
        <div className="card-header bg-dark border-bottom border-secondary p-4">
          <h4 className="mb-0 fw-bold text-center">Backend Connection Required</h4>
        </div>
        <div className="card-body p-4">
          <p className="text-muted text-center mb-4">
            Connect to the remote GPU backend server to run ML inference.
          </p>

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleConnect}>
            <div className="mb-3">
              <label className="form-label text-light">Server IP / Hostname</label>
              <input 
                type="text" 
                className="form-control bg-dark text-white border-secondary" 
                value={settings.ip}
                onChange={(e) => setSettings({ ...settings, ip: e.target.value })}
                placeholder="192.168.1.100"
                required 
              />
            </div>
            
            <div className="mb-3">
              <label className="form-label text-light">Port</label>
              <input 
                type="number" 
                className="form-control bg-dark text-white border-secondary" 
                value={settings.port}
                onChange={(e) => setSettings({ ...settings, port: parseInt(e.target.value) || 8000 })}
                required 
              />
            </div>

            <div className="form-check mb-4">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settings.https}
                onChange={(e) => setSettings({ ...settings, https: e.target.checked })}
                id="httpsCheck" 
              />
              <label className="form-check-label text-light" htmlFor="httpsCheck">
                Use HTTPS (Secure)
              </label>
            </div>

            <button type="submit" className="btn btn-primary w-100 py-2 fw-bold" disabled={loading}>
              {loading ? 'Connecting...' : 'Connect'}
            </button>
          </form>

          <hr className="border-secondary my-4" />
          
          <div className="text-center">
            <button 
              type="button" 
              className="btn btn-outline-info w-100" 
              onClick={handleDiscover}
              disabled={discovering}
            >
              {discovering ? 'Scanning Network...' : 'Discover Servers on LAN'}
            </button>
          </div>

          {discovered.length > 0 && (
            <div className="mt-3">
              <h6 className="text-muted mb-2">Discovered Servers:</h6>
              <ul className="list-group list-group-flush">
                {discovered.map((server, i) => (
                  <li 
                    key={i} 
                    className="list-group-item bg-dark text-white border-secondary d-flex justify-content-between align-items-center"
                    style={{ cursor: 'pointer' }}
                    onClick={() => handleSelectServer(server)}
                  >
                    <span><strong>{server.name}</strong><br/><small className="text-muted">{server.ip}:{server.port}</small></span>
                    <button className="btn btn-sm btn-primary">Select</button>
                  </li>
                ))}
              </ul>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
