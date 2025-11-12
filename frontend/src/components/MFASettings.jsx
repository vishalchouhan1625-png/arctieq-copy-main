import { useState, useEffect } from 'react';
import { Shield, Key, Download, AlertCircle, CheckCircle, Loader2, RefreshCw, X } from 'lucide-react';

/**
 * MFA Settings Component - Feature AUTH-004
 *
 * Provides complete multi-factor authentication management:
 * - Setup MFA with QR code
 * - Enable/disable MFA
 * - View backup codes
 * - Regenerate backup codes
 *
 * Compatible with Google Authenticator, Authy, Microsoft Authenticator, etc.
 */

const MFASettings = () => {
  const [mfaStatus, setMfaStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Setup state
  const [showSetup, setShowSetup] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [secret, setSecret] = useState(null);
  const [backupCodes, setBackupCodes] = useState([]);

  // Verification state
  const [verificationCode, setVerificationCode] = useState('');
  const [password, setPassword] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Load MFA status on mount
  useEffect(() => {
    loadMFAStatus();
  }, []);

  const loadMFAStatus = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:8000/api/auth/mfa/status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setMfaStatus(data);
      } else {
        setError(data.message || 'Failed to load MFA status');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const setupMFA = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:8000/api/auth/mfa/setup', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setQrCode(data.qr_code);
        setSecret(data.secret);
        setBackupCodes(data.backup_codes);
        setShowSetup(true);
        setSuccess('MFA setup initiated. Scan the QR code with your authenticator app.');
      } else {
        setError(data.message || 'Failed to setup MFA');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const enableMFA = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    try {
      setIsVerifying(true);
      setError(null);
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:8000/api/auth/mfa/enable', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code: verificationCode })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('MFA enabled successfully! Your account is now more secure.');
        setShowSetup(false);
        setVerificationCode('');
        loadMFAStatus();
      } else {
        setError(data.message || 'Invalid verification code');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const disableMFA = async () => {
    if (!password) {
      setError('Password is required to disable MFA');
      return;
    }

    try {
      setIsVerifying(true);
      setError(null);
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:8000/api/auth/mfa/disable', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          password,
          code: verificationCode || undefined
        })
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('MFA has been disabled for your account.');
        setPassword('');
        setVerificationCode('');
        loadMFAStatus();
      } else {
        setError(data.message || 'Failed to disable MFA');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const regenerateBackupCodes = async () => {
    if (!password || !verificationCode) {
      setError('Password and MFA code are required');
      return;
    }

    try {
      setIsVerifying(true);
      setError(null);
      const token = localStorage.getItem('token');

      const response = await fetch('http://localhost:8000/api/auth/mfa/regenerate-backup-codes', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password, code: verificationCode })
      });

      const data = await response.json();

      if (data.success) {
        setBackupCodes(data.backup_codes);
        setSuccess('New backup codes generated. Please save them securely!');
        setPassword('');
        setVerificationCode('');
        loadMFAStatus();
      } else {
        setError(data.message || 'Failed to regenerate backup codes');
      }
    } catch (err) {
      setError('Network error: ' + err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const downloadBackupCodes = () => {
    const text = backupCodes.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'arciteq-backup-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading && !mfaStatus) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="w-6 h-6" />
          Two-Factor Authentication
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Add an extra layer of security to your account with TOTP-based 2FA
        </p>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-green-800 dark:text-green-200">{success}</p>
          </div>
          <button onClick={() => setSuccess(null)} className="text-green-600 hover:text-green-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Current Status */}
      {mfaStatus && (
        <div className="p-6 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Status</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                MFA is currently {mfaStatus.mfa_enabled ? 'enabled' : 'disabled'} for {mfaStatus.email}
              </p>
            </div>
            <div className={`px-4 py-2 rounded-full text-sm font-medium ${
              mfaStatus.mfa_enabled
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}>
              {mfaStatus.mfa_enabled ? 'Enabled' : 'Disabled'}
            </div>
          </div>

          {mfaStatus.mfa_enabled && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <Key className="w-4 h-4" />
              <span>{mfaStatus.backup_codes_remaining} backup codes remaining</span>
            </div>
          )}
        </div>
      )}

      {/* MFA Not Enabled - Show Enable Options */}
      {mfaStatus && !mfaStatus.mfa_enabled && !showSetup && (
        <div className="space-y-4">
          <div className="p-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Why enable MFA?
            </h3>
            <ul className="space-y-2 text-gray-700 dark:text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span>Protects your account even if your password is compromised</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span>Industry-standard TOTP compatible with Google Authenticator, Authy, etc.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <span>Backup codes provided for account recovery</span>
              </li>
            </ul>
          </div>

          <button
            onClick={setupMFA}
            disabled={loading}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Setting up...
              </>
            ) : (
              <>
                <Shield className="w-5 h-5" />
                Enable Two-Factor Authentication
              </>
            )}
          </button>
        </div>
      )}

      {/* MFA Setup Flow */}
      {showSetup && (
        <div className="space-y-6">
          {/* Step 1: Scan QR Code */}
          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Step 1: Scan QR Code
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Scan this QR code with your authenticator app (Google Authenticator, Authy, Microsoft Authenticator, etc.)
            </p>

            {qrCode && (
              <div className="flex justify-center mb-4">
                <img src={qrCode} alt="MFA QR Code" className="w-64 h-64" />
              </div>
            )}

            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Or enter this code manually:
              </p>
              <code className="block p-3 bg-white dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 text-center font-mono text-lg">
                {secret}
              </code>
            </div>
          </div>

          {/* Step 2: Backup Codes */}
          {backupCodes.length > 0 && (
            <div className="p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Step 2: Save Backup Codes
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Store these codes in a safe place. Each code can be used once if you lose access to your authenticator app.
              </p>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {backupCodes.map((code, index) => (
                  <div key={index} className="p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600">
                    <code className="font-mono text-sm">{code}</code>
                  </div>
                ))}
              </div>

              <button
                onClick={downloadBackupCodes}
                className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download Backup Codes
              </button>
            </div>
          )}

          {/* Step 3: Verify */}
          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Step 3: Verify Code
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Enter the 6-digit code from your authenticator app to enable MFA
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  maxLength="6"
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-center text-2xl font-mono tracking-widest"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowSetup(false);
                    setVerificationCode('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={enableMFA}
                  disabled={isVerifying || verificationCode.length !== 6}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Enable MFA
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MFA Enabled - Show Management Options */}
      {mfaStatus && mfaStatus.mfa_enabled && (
        <div className="space-y-4">
          {/* Regenerate Backup Codes */}
          <div className="p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Regenerate Backup Codes
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Generate new backup codes. This will invalidate all existing backup codes.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  MFA Code
                </label>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  maxLength="6"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-center font-mono tracking-widest"
                />
              </div>

              <button
                onClick={regenerateBackupCodes}
                disabled={isVerifying || !password || verificationCode.length !== 6}
                className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Regenerate Codes
                  </>
                )}
              </button>

              {/* Show new backup codes if just regenerated */}
              {backupCodes.length > 0 && (
                <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-3">
                    Your New Backup Codes:
                  </p>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {backupCodes.map((code, index) => (
                      <code key={index} className="block p-2 bg-white dark:bg-gray-800 rounded text-xs">
                        {code}
                      </code>
                    ))}
                  </div>
                  <button
                    onClick={downloadBackupCodes}
                    className="w-full px-3 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 flex items-center justify-center gap-2 text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Download Codes
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Disable MFA */}
          <div className="p-6 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <h3 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-4">
              Disable Two-Factor Authentication
            </h3>
            <p className="text-red-700 dark:text-red-300 mb-4">
              Warning: Disabling MFA will make your account less secure.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-red-900 dark:text-red-100 mb-2">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-red-300 dark:border-red-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>

              <button
                onClick={disableMFA}
                disabled={isVerifying || !password}
                className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Disabling...
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4" />
                    Disable MFA
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MFASettings;
