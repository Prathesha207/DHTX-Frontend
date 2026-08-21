import React, { useState, useEffect } from "react";

type ModelSettings = {
  m1_total: number;
  m1_pass: number;
  m2_total: number;
  m2_pass: number;
};

const DEFAULT_SETTINGS: ModelSettings = {
  m1_total: 30,
  m1_pass: 18,
  m2_total: 30,
  m2_pass: 18,
};

export default function InferenceSettingsModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [settings, setSettings] =
    useState<ModelSettings>(DEFAULT_SETTINGS);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [storagePath, setStoragePath] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetchSettings();
    }
  }, [isOpen]);

  const fetchSettings = async () => {
    try {
      setIsFetching(true);
      setError(null);

      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:8000/api";

      const res = await fetch(`${apiBase}/settings/model`);

      if (!res.ok) {
        throw new Error("Failed to load settings");
      }

      const data = await res.json();

      setSettings({
        m1_total: Number(data.m1_total) || DEFAULT_SETTINGS.m1_total,
        m1_pass: Number(data.m1_pass) || DEFAULT_SETTINGS.m1_pass,
        m2_total: Number(data.m2_total) || DEFAULT_SETTINGS.m2_total,
        m2_pass: Number(data.m2_pass) || DEFAULT_SETTINGS.m2_pass,
      });

      // Fetch active storage location
      const storageRes = await fetch(`${apiBase}/storage`);
      if (storageRes.ok) {
        const storageData = await storageRes.json();
        setStoragePath(storageData.root_path || "");
      }
    } catch (e) {
      console.error(e);
      setError("Failed to load settings");
    } finally {
      setIsFetching(false);
    }
  };

  const saveSettings = async () => {
    setError(null);

    // Final frontend validation
    if (!storagePath.trim()) {
      setError("Storage path cannot be empty.");
      return;
    }

    if (settings.m1_total < 1) {
      setError("Socket detection total frames must be at least 1.");
      return;
    }

    if (settings.m1_pass < 1) {
      setError("Socket detection required frames must be at least 1.");
      return;
    }

    if (settings.m1_pass > settings.m1_total) {
      setError(
        "Socket detection required frames cannot exceed total frames."
      );
      return;
    }

    if (settings.m2_total < 1) {
      setError("Inspection total frames must be at least 1.");
      return;
    }

    if (settings.m2_pass < 1) {
      setError("Inspection required frames must be at least 1.");
      return;
    }

    if (settings.m2_pass > settings.m2_total) {
      setError(
        "Inspection required frames cannot exceed total frames."
      );
      return;
    }

    try {
      setLoading(true);

      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:8000/api";

      const res = await fetch(`${apiBase}/settings/model`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      const storageRes = await fetch(`${apiBase}/storage`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ root_path: storagePath.trim() }),
      });

      if (res.ok && storageRes.ok) {
        onClose();
      } else {
        let message = "Failed to update settings or storage path";

        try {
          const data = !res.ok ? await res.json() : await storageRes.json();
          message = data.detail || message;
        } catch {
          // Keep default message
        }

        setError(message);
      }
    } catch (e) {
      console.error(e);
      setError("Network error while saving settings");
    } finally {
      setLoading(false);
    }
  };

  const restoreDefaults = async () => {
    try {
      setLoading(true);
      setError(null);

      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:8000/api";

      const res = await fetch(`${apiBase}/settings/model`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(DEFAULT_SETTINGS),
      });

      if (!res.ok) {
        let message = "Failed to save defaults";

        try {
          const data = await res.json();
          message = data.detail || message;
        } catch {
          // Keep default message
        }

        setError(message);
        return;
      }

      // Update UI only after backend succeeds
      setSettings(DEFAULT_SETTINGS);
    } catch (err) {
      console.error(err);
      setError("Network error while saving defaults");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal modal-blur fade show d-block"
      style={{
        backgroundColor: "rgba(0, 0, 0, 0.5)",
      }}
      tabIndex={-1}
    >
      <div
        className="modal-dialog modal-dialog-centered m-3 mx-sm-auto my-sm-4"
        role="document"
      >
        <div className="modal-content shadow-lg">

          {/* Header */}
          <div className="modal-header">
            <div>
              <h5 className="modal-title mb-1">
                Inference Settings
              </h5>


            </div>

            <button
              type="button"
              className="btn-close"
              onClick={onClose}
              disabled={loading}
              aria-label="Close"
            />
          </div>

          {/* Body */}
          <div className="modal-body">

            {error && (
              <div
                className="alert alert-danger mb-3"
                role="alert"
              >
                {error}
              </div>
            )}

            {isFetching ? (
              <div className="d-flex justify-content-center p-5">
                <div
                  className="spinner-border text-primary"
                  role="status"
                >
                  <span className="visually-hidden">
                    Loading...
                  </span>
                </div>
              </div>
            ) : (
              <div className="row g-3">

                {/* Storage Configuration */}
                <div className="col-12">
                  <div className="p-3 border rounded bg-surface">
                    <h3 className="card-title mb-3">
                      Output Storage Location
                    </h3>
                    <div>
                      <label className="form-label">
                        Root Path
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={storagePath}
                        onChange={(e) => setStoragePath(e.target.value)}
                        placeholder="e.g. C:\Outputs"
                      />
                      <small className="form-hint mt-1 d-block text-muted">
                        This is where all new video uploads and inference results will be saved. Folders will be created automatically.
                      </small>
                    </div>
                  </div>
                </div>

                {/* Socket Detection */}
                <div className="col-12 col-md-6">
                  <div className="p-3 border rounded bg-surface h-100">

                    <h3 className="card-title mb-3">
                      Socket Detection
                    </h3>                    {/* Total Frames */}
                    <div className="mb-3">
                      <label className="form-label">
                        Total Frames
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        value={settings.m1_total}
                        min={1}
                        onChange={(e) => {
                          const newTotal = Math.max(
                            1,
                            parseInt(e.target.value) || 1
                          );

                          setSettings((prev) => ({
                            ...prev,
                            m1_total: newTotal,
                            m1_pass: Math.min(
                              prev.m1_pass,
                              newTotal
                            ),
                          }));
                        }}
                      />
                    </div>

                    {/* Required Frames */}
                    <div>
                      <label className="form-label">
                        Pass Frames
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        value={settings.m1_pass}
                        min={1}
                        max={settings.m1_total}
                        onChange={(e) => {
                          const newPass = Math.min(
                            Math.max(
                              1,
                              parseInt(e.target.value) || 1
                            ),
                            settings.m1_total
                          );

                          setSettings((prev) => ({
                            ...prev,
                            m1_pass: newPass,
                          }));
                        }}
                      />


                    </div>
                  </div>
                </div>

                {/* Inspection Analysis */}
                <div className="col-12 col-md-6">
                  <div className="p-3 border rounded bg-surface h-100">

                    <h3 className="card-title mb-3">
                      Inspection Analysis
                    </h3>                    {/* Total Frames */}
                    <div className="mb-3">
                      <label className="form-label">
                        Total Frames
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        value={settings.m2_total}
                        min={1}
                        onChange={(e) => {
                          const newTotal = Math.max(
                            1,
                            parseInt(e.target.value) || 1
                          );

                          setSettings((prev) => ({
                            ...prev,
                            m2_total: newTotal,
                            m2_pass: Math.min(
                              prev.m2_pass,
                              newTotal
                            ),
                          }));
                        }}
                      />
                    </div>

                    {/* Required Frames */}
                    <div>
                      <label className="form-label">
                        Pass Frames
                      </label>

                      <input
                        type="number"
                        className="form-control"
                        value={settings.m2_pass}
                        min={1}
                        max={settings.m2_total}
                        onChange={(e) => {
                          const newPass = Math.min(
                            Math.max(
                              1,
                              parseInt(e.target.value) || 1
                            ),
                            settings.m2_total
                          );

                          setSettings((prev) => ({
                            ...prev,
                            m2_pass: newPass,
                          }));
                        }}
                      />


                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Footer */}
          <div className="modal-footer">

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={restoreDefaults}
              disabled={loading || isFetching}
            >
              Restore Defaults
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={saveSettings}
              disabled={loading || isFetching}
            >
              {loading ? "Saving..." : "Save Settings"}
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}
