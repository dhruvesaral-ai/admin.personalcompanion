import { useState, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { OtpInput } from '../components/OtpInput';
import { useAuth } from '../context/AuthContext';
import type { OtpChannel } from '../types/api';

export function LoginPage() {
  const { sendOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [channel, setChannel] = useState<OtpChannel>('SMS');
  const [target, setTarget] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSendOtp(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const cleaned = channel === 'SMS' ? target.replace(/\D/g, '') : target.trim();
    if (channel === 'SMS' && !/^\d{10}$/.test(cleaned)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (channel === 'EMAIL' && !cleaned) {
      setError('Enter your email address.');
      return;
    }

    setBusy(true);
    try {
      const response = await sendOtp(channel, cleaned);
      setNotice(response.message);
      setOtp('');
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!/^\d{4}$/.test(otp)) {
      setError('Enter the 4-digit verification code.');
      return;
    }

    const cleanedTarget = channel === 'SMS' ? target.replace(/\D/g, '') : target.trim();

    setBusy(true);
    try {
      await verifyOtp(channel, cleanedTarget, otp);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify code.');
    } finally {
      setBusy(false);
    }
  }

  function handleChannelSwitch(next: OtpChannel) {
    setChannel(next);
    setTarget('');
    setStep('request');
    setOtp('');
    setNotice(null);
    setError(null);
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <Sparkles size={16} aria-hidden="true" />
          <span>Personal Companion</span>
        </div>

        <div className="login-head">
          <h1>Admin sign in</h1>
          <p className="inline-note">
            Sign in with a 4-digit code sent to your admin mobile number or email.
          </p>
        </div>

        <div className="groove" role="tablist" aria-label="Sign in method">
          <button
            type="button"
            role="tab"
            aria-selected={channel === 'SMS'}
            className={`groove-btn${channel === 'SMS' ? ' is-active' : ''}`}
            onClick={() => handleChannelSwitch('SMS')}
          >
            Mobile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={channel === 'EMAIL'}
            className={`groove-btn${channel === 'EMAIL' ? ' is-active' : ''}`}
            onClick={() => handleChannelSwitch('EMAIL')}
          >
            Email
          </button>
        </div>

        {error ? (
          <div className="alert alert--error" role="alert">
            <span>{error}</span>
          </div>
        ) : null}

        {notice ? (
          <div className="alert alert--info" role="status">
            <span>{notice}</span>
          </div>
        ) : null}

        {step === 'request' ? (
          <form className="login-form" onSubmit={handleSendOtp} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="login-target">
                {channel === 'EMAIL' ? 'Email address' : 'Mobile number'}
              </label>

              {channel === 'SMS' ? (
                <div className="phone-input-group">
                  <span className="phone-prefix fig" aria-hidden="true">
                    +91
                  </span>
                  <input
                    id="login-target"
                    name="target"
                    className="input fig"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="9305335095"
                    value={target}
                    onChange={(event) =>
                      setTarget(event.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    disabled={busy}
                    required
                  />
                </div>
              ) : (
                <input
                  id="login-target"
                  name="target"
                  className="input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="admin@example.com"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  disabled={busy}
                  required
                />
              )}

              <span className="field-hint">
                {channel === 'EMAIL'
                  ? 'We will send a 4-digit code via Resend.'
                  : 'Enter your 10-digit mobile number; +91 is added automatically.'}
              </span>
            </div>

            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Sending code…' : 'Send code'}
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={handleVerifyOtp} noValidate>
            <div className="field">
              <span className="field-label">Enter 4-digit code</span>
              <OtpInput value={otp} onChange={setOtp} length={4} disabled={busy} />
              <span className="field-hint">
                Sent to {channel === 'SMS' ? `+91 ${target}` : target}
              </span>
            </div>

            <div className="login-actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={busy || otp.length !== 4}
              >
                {busy ? 'Verifying…' : 'Verify and sign in'}
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={busy}
                onClick={() => {
                  setStep('request');
                  setOtp('');
                  setNotice(null);
                  setError(null);
                }}
              >
                Use a different {channel === 'EMAIL' ? 'email' : 'number'}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
