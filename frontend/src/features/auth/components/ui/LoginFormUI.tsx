interface LoginFormUIProps {
  identifier: string;
  setIdentifier: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  showPw: boolean;
  setShowPw: (value: boolean) => void;
  loading: boolean;
  error: string | null;
  fieldError: { identifier?: string; password?: string };
  onSubmit: () => void;
}

export default function LoginFormUI({
  identifier,
  setIdentifier,
  password,
  setPassword,
  showPw,
  setShowPw,
  loading,
  error,
  fieldError,
  onSubmit,
}: LoginFormUIProps) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <div className="form-group">
        <label>Email hoặc số điện thoại</label>
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="Nhập email hoặc số điện thoại"
          className={fieldError.identifier ? 'error' : ''}
        />
        {fieldError.identifier && <span className="error-text">{fieldError.identifier}</span>}
      </div>

      <div className="form-group">
        <label>Mật khẩu</label>
        <div className="password-input">
          <input
            type={showPw ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu"
            className={fieldError.password ? 'error' : ''}
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            className="toggle-password"
          >
            {showPw ? 'Ẩn' : 'Hiện'}
          </button>
        </div>
        {fieldError.password && <span className="error-text">{fieldError.password}</span>}
      </div>

      {error && <div className="error-banner">{error}</div>}

      <button type="submit" disabled={loading} className="submit-btn">
        {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </button>
    </form>
  );
}
