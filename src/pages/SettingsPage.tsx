import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Settings, User, Shield, Bell, Loader2, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();

  // Profile
  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // PIN
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  // Password
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async () => {
    if (!name.trim()) { toast.error('Name cannot be empty'); return; }
    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim() });
      toast.success('Profile updated');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePin = async () => {
    if (newPin && newPin.length !== 4) { toast.error('PIN must be exactly 4 digits'); return; }
    setSavingPin(true);
    try {
      await updateProfile({ pin: newPin });
      toast.success(newPin ? 'PIN updated' : 'PIN removed');
      setNewPin('');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update PIN');
    } finally {
      setSavingPin(false);
    }
  };

  const savePassword = async () => {
    if (!oldPassword || !newPassword) { toast.error('Fill in both password fields'); return; }
    if (newPassword.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (newPassword !== confirmPassword) { toast.error('Passwords do not match'); return; }
    setSavingPassword(true);
    try {
      await updateProfile({ oldPassword, newPassword });
      toast.success('Password changed');
      setOldPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account preferences</p>
      </div>

      {/* Profile */}
      <div className="stat-card space-y-4">
        <div className="flex items-center gap-3">
          <User className="h-5 w-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Profile</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Full Name</label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Email</label>
            <Input value={user?.email || ''} disabled className="opacity-60" />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={saveProfile} disabled={savingProfile} size="sm">
            {savingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Check className="h-3.5 w-3.5 mr-1.5" />}
            Save Profile
          </Button>
        </div>
      </div>

      {/* Security — PIN */}
      <div className="stat-card space-y-4">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">PIN Login</h3>
        </div>
        <p className="text-xs text-muted-foreground">Set a 4-digit PIN for quick offline login. Leave blank to remove.</p>
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="text-xs text-muted-foreground block mb-1.5">New PIN <span className="text-muted-foreground/60">(4 digits)</span></label>
            <Input
              type="password"
              maxLength={4}
              value={newPin}
              onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="tracking-widest"
            />
          </div>
          <Button onClick={savePin} disabled={savingPin} size="sm" variant="outline">
            {savingPin ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save PIN'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Current PIN: <span className="font-medium">{user?.pin ? '****' : 'Not set'}</span>
        </p>
      </div>

      {/* Security — Password */}
      <div className="stat-card space-y-4">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Change Password</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Current Password</label>
            <Input type="password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">New Password</label>
            <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Confirm New Password</label>
            <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={savePassword} disabled={savingPassword} size="sm">
            {savingPassword ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
            Change Password
          </Button>
        </div>
      </div>

      {/* Notifications */}
      <div className="stat-card">
        <div className="flex items-center gap-3 mb-3">
          <Bell className="h-5 w-5 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Account Info</h3>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-xs text-muted-foreground block">Member Since</span>{user ? new Date(user.created_at).toLocaleDateString() : '—'}</div>
          <div><span className="text-xs text-muted-foreground block">Account ID</span><span className="font-mono text-xs">#{user?.id}</span></div>
        </div>
      </div>
    </div>
  );
}
