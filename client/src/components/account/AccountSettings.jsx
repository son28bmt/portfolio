import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import AccountFeedback from './AccountFeedback';
import { inputClass, panelClass, primaryButtonClass } from './accountStyles';

const profileFields = [
  { name: 'fullName', label: 'Họ và tên', autoComplete: 'name', span: 'sm:col-span-2' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Số điện thoại', type: 'tel', autoComplete: 'tel' },
];

const readProfile = (account) => ({
  fullName: account?.fullName || '',
  email: account?.email || '',
  phone: account?.phone || '',
});

const emptyPasswords = { currentPassword: '', newPassword: '' };

export const AccountProfile = () => {
  const { account, updateAccount } = useAuth();
  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({});
  const profile = { ...readProfile(account), ...draft };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback({});
    try {
      const { data } = await api.put('/account/me', profile);
      updateAccount(data);
      setDraft({});
      setFeedback({ notice: 'Đã cập nhật thông tin tài khoản.' });
    } catch (error) {
      setFeedback({ error: error?.response?.data?.message || 'Không thể cập nhật thông tin.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="account-profile-title" className={panelClass}>
      <h2 id="account-profile-title" className="text-xl font-bold sm:text-2xl">Thông tin cá nhân</h2>
      <form onSubmit={saveProfile} className="mt-5 space-y-5">
        <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
          {profileFields.map(({ name, label, type, autoComplete, span }) => (
            <label key={name} className={`space-y-2 text-sm font-medium ${span || ''}`}>
              <span className="block">{label}</span>
              <input
                name={name}
                type={type}
                autoComplete={autoComplete}
                value={profile[name]}
                onChange={(event) => setDraft((previous) => ({ ...previous, [name]: event.target.value }))}
                className={inputClass}
              />
            </label>
          ))}
        </fieldset>
        <dl className="flex flex-wrap items-baseline gap-x-2 rounded-md border border-border px-3 py-2.5 text-sm">
          <dt className="text-muted">Hạng thành viên</dt>
          <dd className="break-all font-medium">{!account?.tier || account.tier === 'standard' ? 'Tiêu chuẩn' : account.tier}</dd>
        </dl>
        <AccountFeedback {...feedback} />
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? 'Đang lưu…' : 'Lưu thông tin'}
        </button>
      </form>
    </section>
  );
};

export const AccountSecurity = () => {
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({});

  const changePassword = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback({});
    try {
      const { data } = await api.put('/account/password', passwords);
      setPasswords(emptyPasswords);
      setFeedback({ notice: data?.message || 'Đã đổi mật khẩu.' });
    } catch (error) {
      setFeedback({ error: error?.response?.data?.message || 'Không thể đổi mật khẩu.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="account-security-title" className={panelClass}>
      <h2 id="account-security-title" className="text-xl font-bold sm:text-2xl">Đổi mật khẩu</h2>
      <form onSubmit={changePassword} className="mt-5 max-w-md space-y-5">
        <fieldset disabled={saving} className="space-y-4">
          <label className="block space-y-2 text-sm font-medium">
            <span className="block">Mật khẩu hiện tại</span>
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              value={passwords.currentPassword}
              onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
              className={inputClass}
            />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span className="block">Mật khẩu mới</span>
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              aria-describedby="account-password-length"
              value={passwords.newPassword}
              onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
              className={inputClass}
            />
            <span id="account-password-length" className="block text-xs font-normal text-muted">Tối thiểu 6 ký tự.</span>
          </label>
        </fieldset>
        <AccountFeedback {...feedback} />
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? 'Đang cập nhật…' : 'Đổi mật khẩu'}
        </button>
      </form>
    </section>
  );
};
