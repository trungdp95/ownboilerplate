interface ForgotPasswordUIProps {
  email: string;
  setEmail: (value: string) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  onSubmit: () => void;
  onBackToLogin: () => void;
}

export default function ForgotPasswordUI({
  email,
  setEmail,
  loading,
  error,
  success,
  onSubmit,
  onBackToLogin,
}: ForgotPasswordUIProps) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <div className="form-group">
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Nhập email của bạn"
        />
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <button type="submit" disabled={loading} className="submit-btn">
        {loading ? 'Đang gửi...' : 'Gửi mã OTP'}
      </button>

      <button type="button" onClick={onBackToLogin} className="back-btn">
        Quay lại đăng nhập
      </button>
    </form>
  );
}
