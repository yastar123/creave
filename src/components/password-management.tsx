import { useState, type FormEvent } from "react";

export function PasswordChangeDialog({ onClose }: { onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    if (newPassword.length < 12) {
      setError("The new password must be at least 12 characters.");
      return;
    }
    if (newPassword.length > 128) {
      setError("The new password must be 128 characters or fewer.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/cms/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok) throw new Error(result.error || "Could not change the password.");
      setSuccess("Password changed. Other devices will be signed out.");
      setSubmitting(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not change the password.");
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-screen auth-dialog-overlay">
      <section
        aria-labelledby="password-change-heading"
        aria-modal="true"
        className="auth-card"
        role="dialog"
      >
        <span className="auth-eyebrow">CREVORA / ACCOUNT</span>
        <h1 id="password-change-heading">Change your password.</h1>
        <p>
          Changing your password signs out all other devices. Passwords stored in the
          .env file no longer apply after this change.
        </p>
        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          <label>
            Current password
            <input
              aria-invalid={Boolean(error)}
              autoComplete="current-password"
              autoFocus
              maxLength={128}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
            />
          </label>
          <label>
            New password
            <input
              aria-invalid={Boolean(error)}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              type={showPasswords ? "text" : "password"}
              value={newPassword}
            />
          </label>
          <p className="auth-password-rule">
            <span aria-hidden="true">{newPassword.length >= 12 ? "✓" : "○"}</span>
            Minimum 12 characters
          </p>
          <label>
            Confirm new password
            <input
              aria-invalid={Boolean(error)}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
            />
          </label>
          <button
            className="auth-text-button"
            onClick={() => setShowPasswords((visible) => !visible)}
            type="button"
          >
            {showPasswords ? "Hide passwords" : "Show passwords"}
          </button>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="auth-success" role="status">
              {success}
            </p>
          )}
          <button className="auth-submit" disabled={submitting} type="submit">
            {submitting ? "Saving…" : "Change password"}
          </button>
          <button
            className="auth-text-button"
            disabled={submitting}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
        </form>
      </section>
    </div>
  );
}
