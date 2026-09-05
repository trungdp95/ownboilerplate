interface ResetPasswordUIProps {
  email: string;
  setEmail: (value: string) => void;
  otp: string;
  setOtp: (value: string) => void;
  newPassword: string;
  setNewPassword: (value: string) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  onSubmit: () => void;
  onBackToLogin: () => void;
}

export default function ResetPasswordUI({
  email,
  setEmail,
  otp,
  setOtp,
  newPassword,
  setNewPassword,
  loading,
  error,
  success,
  onSubmit,
  onBackToLogin,
}: ResetPasswordUIProps) {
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

      <div className="form-group">
        <label>Mã OTP</label>
        <input
          type="text"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="Nhập mã OTP 6 chữ số"
          maxLength={6}
        />
      </div>

      <div className="form-group">
        <label>Mật khẩu mới</label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)"
        />
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <button type="submit" disabled={loading} className="submit-btn">
        {loading ? 'Đang đặt lại...' : 'Đặt lại mật khẩu'}
      </button>

      <button type="button" onClick={onBackToLogin} className="back-btn">
        Quay lại đăng nhập
      </button>
    </form>
  );
}
