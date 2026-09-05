interface RegisterFormUIProps {
  formData: {
    full_name: string;
    email: string;
    password: string;
    role: string;
    username?: string;
    phone?: string;
    province_code?: string;
  };
  setFormData: (data: any) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  onSubmit: () => void;
}

export default function RegisterFormUI({
  formData,
  setFormData,
  loading,
  error,
  success,
  onSubmit,
}: RegisterFormUIProps) {
  const handleChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <div className="form-group">
        <label>Họ tên</label>
        <input
          type="text"
          value={formData.full_name}
          onChange={(e) => handleChange('full_name', e.target.value)}
          placeholder="Nhập họ tên đầy đủ"
        />
      </div>

      <div className="form-group">
        <label>Email</label>
        <input
          type="email"
          value={formData.email}
          onChange={(e) => handleChange('email', e.target.value)}
          placeholder="Nhập email"
        />
      </div>

      <div className="form-group">
        <label>Mật khẩu</label>
        <input
          type="password"
          value={formData.password}
          onChange={(e) => handleChange('password', e.target.value)}
          placeholder="Nhập mật khẩu (ít nhất 6 ký tự)"
        />
      </div>

      <div className="form-group">
        <label>Loại tài khoản</label>
        <select
          value={formData.role}
          onChange={(e) => handleChange('role', e.target.value)}
        >
          <option value="BUYER">Người mua</option>
          <option value="BROKER">Môi giới</option>
        </select>
      </div>

      <div className="form-group">
        <label>Tên người dùng (tùy chọn)</label>
        <input
          type="text"
          value={formData.username || ''}
          onChange={(e) => handleChange('username', e.target.value)}
          placeholder="Nhập tên người dùng"
        />
      </div>

      <div className="form-group">
        <label>Số điện thoại (tùy chọn)</label>
        <input
          type="tel"
          value={formData.phone || ''}
          onChange={(e) => handleChange('phone', e.target.value)}
          placeholder="Nhập số điện thoại"
        />
      </div>

      <div className="form-group">
        <label>Tỉnh/Thành phố (tùy chọn)</label>
        <input
          type="text"
          value={formData.province_code || ''}
          onChange={(e) => handleChange('province_code', e.target.value)}
          placeholder="Nhập mã tỉnh/thành phố"
        />
      </div>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <button type="submit" disabled={loading} className="submit-btn">
        {loading ? 'Đang đăng ký...' : 'Đăng ký'}
      </button>
    </form>
  );
}
