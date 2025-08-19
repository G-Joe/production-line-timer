import React from "react";
import { useState } from "react";
import { sessionManager } from "../utils/sessionManager";

function Login({ onSessionStart }) {
  const [formData, setFormData] = useState({
    loginId: "",
    buildNumber: "",
  });
  const [buildData, setBuildData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.loginId.trim() || !formData.buildNumber.trim()) {
      setError("Login ID and Build Number are required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      //Fetch build data
      const build = await sessionManager.getBuildData(formData.buildNumber);
      setBuildData(build);
      setStep(2);
    } catch (error) {
      setError(
        error.message ||
          "Failed to fetch build data. Please check the build number."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    setError("");

    try {
      //Start the session
      const response = await sessionManager.startSession(
        formData.loginId.trim(),
        formData.buildNumber.trim()
      );

      if (response.success) {
        const sessionData = {
          sessionId: response.sessionId,
          loginId: formData.loginId.trim(),
          buildNumber: formData.buildNumber.trim(),
          numberOfParts: buildData.numberOfParts,
          timePerPart: buildData.timePerPart,
          startTime: response.session.startTime || new Date().toISOString(),
          totalPausedTime: 0,
          defects: 0,
        };
        onSessionStart(sessionData);
      } else {
        setError("Failed to start session");
      }
    } catch (err) {
      setError(err.message || "An error occurred while starting the session");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep(1);
    setBuildData(null);
    setError("");
  };

  const totalTime = buildData
    ? buildData.numberOfParts * buildData.timePerPart
    : 0;
  const formattedTime =
    totalTime > 0 ? `${Math.floor(totalTime / 60)}h ${totalTime % 60}m` : "";

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h2>Production Line Login</h2>
          <p>Enter your details to start a work session</p>
        </div>
        {step === 1 && (
          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="loginId">Login ID:</label>
              <input
                type="text"
                id="loginId"
                name="loginId"
                value={formData.loginId}
                onChange={handleInputChange}
                placeholder="Enter your login ID"
                disabled={loading}
                autoComplete="username"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="buildNumber">Build Number:</label>
              <input
                type="text"
                id="buildNumber"
                name="buildNumber"
                value={formData.buildNumber}
                onChange={handleInputChange}
                placeholder="Enter the build number"
                disabled={loading}
                autoComplete="off"
                required
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                loading ||
                !formData.loginId.trim() ||
                !formData.buildNumber.trim()
              }
            >
              {loading ? (
                <>
                  <span className="spinner">Validating...</span>
                </>
              ) : (
                "Continue"
              )}
            </button>
          </form>
        )}

        {step === 2 && buildData && (
          <div className="build-confirmation">
            <div className="confirmation-header">
              <h3>Build Information</h3>
              <p>Please confirm the following details before starting:</p>
            </div>

            <div className="build-details">
              <div className="detail-row">
                <span className="detail-label">User:</span>
                <span className="detail-value">{formData.loginId}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Build Number:</span>
                <span className="detail-value">{buildData.buildNumber}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Number of Parts:</span>
                <span className="detail-value">{buildData.numberOfParts}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Time per Part:</span>
                <span className="detail-value">
                  {buildData.timePerPart} minutes
                </span>
              </div>
              <div className="detail-row total-time">
                <span className="detail-label">Total Allocated Time:</span>
                <span className="detail-value">{formattedTime}</span>
              </div>
            </div>
            {error && <div className="error-message">{error}</div>}

            <div className="confirmation-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleBack}
                disabled={loading}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-success"
                onClick={handleStart}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>Starting...
                  </>
                ) : (
                  "Start Session"
                )}
              </button>
            </div>
          </div>
        )}

        <div className="login-footer">
          <div className="sample-builds">
            <h4>Sample Build Numbers for Testing:</h4>
            <div className="sample-list">
              <code>B001</code>
              <code>B002</code>
              <code>B003</code>
              <code>B004</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
