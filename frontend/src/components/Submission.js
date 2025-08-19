import React from "react";
import { useState } from "react";
import { sessionManager } from "../utils/sessionManager";

function Submission({ sessionData, onBackToTimer, onSessionComplete }) {
  const [totalParts, setTotalParts] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e) => {
    const value = e.target.value;
    if (value === "" || (parseInt(value) >= 0 && !isNaN(parseInt(value)))) {
      setTotalParts(value);
      setError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const partsCompleted = parseInt(totalParts);

    if (isNaN(partsCompleted) || partsCompleted < 0) {
      setError("Please enter a valid number of completed parts (0 or more)");
      return;
    }
    setLoading(true);
    setError("");

    try {
      await sessionManager.completeSession(
        sessionData.sessionId,
        partsCompleted,
        false
      );
      onSessionComplete();
    } catch (err) {
      console.error("Error completing session:", err);
      setError(err.message || "Failed to submit session. Please try again");
    } finally {
      setLoading(false);
    }
  };

  const calculateElapsedTime = () => {
    const startTime = new DataTransfer(sessionData.startTime);
    const now = new Date();
    const elapsed = now - startTime;
    const pausedTime = (sessionData.totalPausedTime || 0) * 1000;
    const activeTime = elapsed - pausedTime;

    return {
      total: elapsed,
      active: activeTime,
      paused: pausedTime,
    };
  };

  const formatTime = (milliseconds) => {
    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((milliseconds % (1000 * 60)) / 1000);

    return `${hours}h ${minutes}m ${seconds}s`;
  };

  const timeData = calculateElapsedTime();
  const totalAllowedTime =
    sessionData.numberOfParts * sessionData.timePart * 60 * 1000;
  const isOvertime = timeData.active > totalAllowedTime;

  return (
    <div className="submission-container">
      <div className="submission-card">
        <div className="submission-header">
          <h2>Final Submission</h2>
          <p>
            Please review your work session and enter the total parts completed
          </p>
        </div>

        <div className="session-summary">
          <h3>Session Summary</h3>
          <div className="summary-grid">
            <div className="summary-grid">
              <span className="summary-label">User:</span>
              <span className="summary-value">{sessionData.loginId}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Build Number:</span>
              <span className="summary-value">{sessionData.buildNumber}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Target Parts:</span>
              <span className="summary-value">{sessionData.numberOfParts}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Target per Part:</span>
              <span className="summary-value">{sessionData.timePerPart}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Allocated Time:</span>
              <span className="summary-value">
                {formatTime(totalAllowedTime)}
              </span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Active Time:</span>
              <span className={`summary-value ${isOvertime ? "overtime" : ""}`}>
                {formatTime(timeData.active)} {isOvertime && "(OVERTIME)"}
              </span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Paused Time:</span>
              <span className="summary-value">
                {formatTime(timeData.paused)}
              </span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Defects:</span>
              <span className="summary-value">{sessionData.defects || 0}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="completion-form">
          <div className="form-group">
            <label htmlFor="totalParts">Total Parts Completed</label>
            <div className="parts-input-container">
              <input
                type="number"
                id="totalParts"
                value={totalParts}
                onChange={handleInputChange}
                placeholder="Enter number of completed parts"
                min="0"
                disabled={loading}
                autoFocus
              />
              <div className="parts-help">
                <small>
                  Target was <strong>{sessionData.numberOfParts}</strong> parts
                </small>
              </div>
            </div>
          </div>
          {error && <div className="error-message">{error}</div>}

          {totalParts === "" && !isNaN(parseInt(totalParts)) && (
            <div className="performance-indicator">
              <div className="performance-stats">
                <div className="stat">
                  <span className="stat-label">Completion Rate:</span>
                  <span className="stat-value">
                    {Math.round(
                      (parseInt(totalParts) / sessionData.numberOfParts) * 100
                    )}
                    %
                  </span>
                </div>
                <div className="stat">
                  <span className="stat-label">Parts/Hour:</span>
                  <span className="stat-value">
                    {(
                      parseInt(totalParts) /
                      (timeData.active / (1000 * 60 * 60))
                    ).toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onBackToTimer}
              disabled={loading}
            >
              Back to Timer
            </button>
            <button
              type="submit"
              className="btn btn-success btn-large"
              disabled={
                loading || totalParts === "" || isNaN(parseInt(totalParts))
              }
            >
              {loading ? (
                <>
                  <span className="spinner">Submitting...</span>
                </>
              ) : (
                "Submit Session"
              )}
            </button>
          </div>
        </form>
        {isOvertime && (
          <div className="overtime-warning">
            <div className="warning-icon">Warning</div>
            <div className="warning-text">
              <strong>Overtime Detected:</strong>
              This session exceeded the allocated time. Please review your work
              process for future improvements.
            </div>
          </div>
        )}

        <div className="submission-notes">
          <h4>Notes:</h4>
          <ul>
            <li>Once submitted, this season cannot be modified</li>
            <li>
              All timing data and defects have been automatically recorded
            </li>
            <li>You can return to the timer if you need to continue working</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default Submission;

//
