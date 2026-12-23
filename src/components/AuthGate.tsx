import React, { useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Camera,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  CLUB_CODE,
  CLUB_NAME,
  MemberProfile,
  PositionGroup,
  STADIUM_HERO_PATH,
} from '../types';
import { POSITIONS_CATALOG } from '../data/seed';
import { compressImageFile } from '../utils/storage';
import { ClubCrest } from './ClubCrest';
import { Avatar } from './Avatar';

export interface PlayerRegisterPayload {
  email: string;
  password: string;
  name: string;
  phone: string;
  age: number;
  jerseyNumber: number;
  position: string;
  positionGroup: PositionGroup;
  joinCode: string;
  photoDataUrl?: string;
}

export interface PlayerProfileCompletionPayload {
  name: string;
  phone: string;
  age: number;
  jerseyNumber: number;
  position: string;
  positionGroup: PositionGroup;
  joinCode: string;
  photoDataUrl?: string;
}

interface AuthGateProps {
  firebaseUser: FirebaseUser | null;
  authLoading: boolean;
  needsRegistration: boolean;
  registrationCodeRequired: boolean;
  pendingMember: MemberProfile | null;
  authError: string | null;
  onAdminSignIn: (email: string, password: string) => Promise<void>;
  onPlayerSignIn: (email: string, password: string) => Promise<void>;
  onPlayerRegister: (payload: PlayerRegisterPayload) => Promise<void>;
  onCompleteRegistration: (payload: PlayerProfileCompletionPayload) => Promise<void>;
  onSignOut: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  firebaseUser,
  authLoading,
  needsRegistration,
  registrationCodeRequired,
  pendingMember,
  authError,
  onAdminSignIn,
  onPlayerSignIn,
  onPlayerRegister,
  onCompleteRegistration,
  onSignOut,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [loginTab, setLoginTab] = useState<'player' | 'admin'>('player');
  const [playerMode, setPlayerMode] = useState<'login' | 'register'>('login');

  // Shared login / signup credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Player profile fields
  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('22');
  const [jerseyNumber, setJerseyNumber] = useState('14');
  const [position, setPosition] = useState(POSITIONS_CATALOG[6].label);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoLoading, setPhotoLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
  }, [loginTab, playerMode]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image must be under 5 MB.');
      return;
    }
    setFormError(null);
    setPhotoLoading(true);
    try {
      const compressed = await compressImageFile(file, 180, 0.65);
      if (compressed.length > 58000) {
        const smaller = await compressImageFile(file, 130, 0.55);
        setPhotoDataUrl(smaller);
      } else {
        setPhotoDataUrl(compressed);
      }
    } catch {
      setFormError('Could not process photo. Try another image.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const validateProfileFields = (requireInvite: boolean): PlayerProfileCompletionPayload | null => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim().replace(/\s+/g, ' ');
    const parsedAge = parseInt(age, 10);
    const parsedJersey = parseInt(jerseyNumber, 10);
    const trimmedCode = joinCode.trim();

    if (requireInvite && (trimmedCode.length < 4 || trimmedCode.length > 24)) {
      setFormError('Enter a valid Club Invite Code (4–24 characters).');
      return null;
    }
    if (trimmedCode && (trimmedCode.length < 4 || trimmedCode.length > 24)) {
      setFormError('Club Invite Code must be 4–24 characters.');
      return null;
    }
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setFormError('Enter your full name.');
      return null;
    }
    const digits = trimmedPhone.replace(/\D/g, '');
    if (!/^\+?[0-9\s()-]+$/.test(trimmedPhone) || digits.length < 6 || digits.length > 15) {
      setFormError('Enter a valid phone number.');
      return null;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 12 || parsedAge > 65) {
      setFormError('Age must be between 12 and 65.');
      return null;
    }
    if (Number.isNaN(parsedJersey) || parsedJersey < 1 || parsedJersey > 99) {
      setFormError('Jersey number must be between 1 and 99.');
      return null;
    }

    const posEntry = POSITIONS_CATALOG.find((p) => p.label === position);
    return {
      name: trimmedName,
      phone: trimmedPhone,
      age: parsedAge,
      jerseyNumber: parsedJersey,
      position,
      positionGroup: posEntry ? posEntry.group : 'MID',
      joinCode: trimmedCode,
      photoDataUrl,
    };
  };

  const handlePlayerLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Enter your password (6+ characters).');
      return;
    }
    setSubmitting(true);
    try {
      await onPlayerSignIn(cleanEmail, password);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlayerRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    const profile = validateProfileFields(true);
    if (!profile) return;

    setSubmitting(true);
    try {
      await onPlayerRegister({
        email: cleanEmail,
        password,
        ...profile,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const profile = validateProfileFields(registrationCodeRequired);
    if (!profile) return;

    setSubmitting(true);
    try {
      await onCompleteRegistration(profile);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setFormError('Enter your Admin email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await onAdminSignIn(cleanEmail, password);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderProfileFields = (requireInvite: boolean) => (
    <>
      <div className="flex items-center gap-3.5 rounded-xl border border-[#18284B] bg-[#060D1F] p-3">
        <Avatar
          name={name || 'Player'}
          photoDataUrl={photoDataUrl}
          jerseyNumber={parseInt(jerseyNumber, 10) || 0}
          size="md"
          ring="gold"
        />
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-[#CBD5E1]">Player Photo</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={photoLoading}
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E315C] bg-[#0B152D] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#A855F7] disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5 text-[#C084FC]" />
              {photoLoading ? 'Processing...' : photoDataUrl ? 'Change Photo' : 'Add Photo'}
            </button>
            {photoDataUrl && (
              <button
                type="button"
                onClick={() => setPhotoDataUrl(undefined)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-[#FCA5A5] hover:bg-[#C42838]/15"
                aria-label="Remove photo"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <label className="block">
        <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#C084FC]">
          <KeyRound className="h-3.5 w-3.5" />
          Club Invite Code {requireInvite ? '*' : ''}
        </span>
        <input
          type="text"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          placeholder="Ask your Admin for the Invite Code"
          required={requireInvite}
          maxLength={24}
          autoComplete="off"
          className="w-full rounded-lg border border-[#A855F7]/50 bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs text-[#CBD5E1]">Full Name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          required
          maxLength={60}
          className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs text-[#CBD5E1]">Phone Number</span>
        <input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="01XXXXXXXXX"
          required
          maxLength={20}
          className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] tabular-nums focus:border-[#A855F7] focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="mb-1 block text-xs text-[#CBD5E1]">Age</span>
          <input
            type="number"
            min={12}
            max={65}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            required
            className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-[#F1F5F9] tabular-nums focus:border-[#A855F7] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs text-[#CBD5E1]">Jersey #</span>
          <input
            type="number"
            min={1}
            max={99}
            value={jerseyNumber}
            onChange={(e) => setJerseyNumber(e.target.value)}
            required
            className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-[#F1F5F9] tabular-nums focus:border-[#A855F7] focus:outline-none"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs text-[#CBD5E1]">Position</span>
        <select
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
        >
          {POSITIONS_CATALOG.map((p) => (
            <option key={p.label} value={p.label}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060D1F]">
        <ClubCrest size="lg" />
      </div>
    );
  }

  // Pending / Rejected screen
  if (pendingMember) {
    const isRejected = pendingMember.status === 'rejected';
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#060D1F] px-4 py-10">
        <img
          src={STADIUM_HERO_PATH}
          alt="Stadium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#1E315C] bg-[#0B152D]/95 p-7 text-center shadow-2xl">
          <ClubCrest size="lg" />
          <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
            {isRejected ? (
              <>
                <XCircle className="h-4 w-4 text-[#EE5C6A]" />
                <span className="text-[#FCA5A5]">Declined</span>
              </>
            ) : (
              <>
                <Clock className="h-4 w-4 text-[#C084FC]" />
                <span className="text-[#C084FC]">Waiting for Admin Approval</span>
              </>
            )}
          </div>
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#18284B] bg-[#060D1F] p-3.5 text-left">
            <Avatar
              name={pendingMember.name}
              photoDataUrl={pendingMember.photoDataUrl}
              jerseyNumber={pendingMember.jerseyNumber}
              size="md"
              ring="gold"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#F1F5F9]">{pendingMember.name}</p>
              <p className="text-xs text-[#94A3B8] tabular-nums">
                {pendingMember.positionGroup} · #{pendingMember.jerseyNumber}
              </p>
              {pendingMember.phone && (
                <p className="text-xs text-[#C084FC] tabular-nums">{pendingMember.phone}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1E315C] bg-[#101E3D] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] hover:border-[#A855F7]"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Fallback completion screen if user authenticated but profile doc wasn't created yet
  if (firebaseUser && needsRegistration) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#060D1F] px-4 py-10">
        <img
          src={STADIUM_HERO_PATH}
          alt="Kamikaze FC stadium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#1E315C] bg-[#0B152D]/95 p-7 shadow-2xl backdrop-blur-md">
          <div className="flex flex-col items-center text-center">
            <ClubCrest size="md" />
            <h1 className="font-display mt-3 text-2xl font-extrabold tracking-wide text-[#F8FAFC]">
              Complete Registration
            </h1>
            <p className="text-xs text-[#94A3B8]">{firebaseUser.email}</p>
          </div>

          <form onSubmit={handleCompleteProfileSubmit} className="mt-5 space-y-3">
            {renderProfileFields(registrationCodeRequired)}

            {(formError || authError) && (
              <p className="rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {formError || authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Submit Registration'}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="w-full pt-1 text-center text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              Sign out &amp; use another account
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Main Email + Password Login / Registration Screen (NO Google Sign-In)
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#060D1F] px-4 py-8">
      <img
        src={STADIUM_HERO_PATH}
        alt="Kamikaze FC stadium"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#060D1F]/70 via-[#060D1F]/85 to-[#060D1F]" />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#1E315C] bg-[#0B152D]/95 p-6 shadow-2xl backdrop-blur-md sm:p-7">
        <div className="flex flex-col items-center text-center">
          <ClubCrest size="lg" />
          <h1 className="font-display mt-3 text-3xl font-extrabold tracking-wide text-[#F8FAFC]">
            {CLUB_NAME}
          </h1>
          <p className="mt-0.5 text-xs font-medium tracking-widest text-[#C084FC]">{CLUB_CODE}</p>
        </div>

        <div className="mt-5 grid grid-cols-2 rounded-lg border border-[#18284B] bg-[#060D1F] p-1">
          <button
            type="button"
            onClick={() => setLoginTab('player')}
            className={`rounded-md py-2 text-xs font-semibold transition-colors ${
              loginTab === 'player'
                ? 'bg-white text-[#060D1F]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Player
          </button>
          <button
            type="button"
            onClick={() => setLoginTab('admin')}
            className={`rounded-md py-2 text-xs font-semibold transition-colors ${
              loginTab === 'admin'
                ? 'bg-[#C42838] text-white'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            Admin
          </button>
        </div>

        {loginTab === 'admin' ? (
          <form onSubmit={handleAdminSubmit} className="mt-5 space-y-3">
            <div className="flex items-center gap-2 rounded-lg border border-[#C42838]/30 bg-[#C42838]/10 px-3 py-2 text-xs text-[#FCA5A5]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Admin Login — enter your club Admin email &amp; password.</span>
            </div>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                <Mail className="h-3.5 w-3.5 text-[#C084FC]" />
                Admin Email
              </span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kkfc@gmail.com"
                required
                className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                <Lock className="h-3.5 w-3.5 text-[#C084FC]" />
                Admin Password
              </span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  minLength={6}
                  maxLength={64}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 pr-10 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F1F5F9]"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {(formError || authError) && (
              <p className="rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {formError || authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#C42838] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D93646] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {submitting ? 'Signing in...' : 'Admin Sign In'}
            </button>
          </form>
        ) : playerMode === 'login' ? (
          <form onSubmit={handlePlayerLoginSubmit} className="mt-5 space-y-3">
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                <Mail className="h-3.5 w-3.5 text-[#C084FC]" />
                Email Address
              </span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                <Lock className="h-3.5 w-3.5 text-[#C084FC]" />
                Password
              </span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  minLength={6}
                  maxLength={64}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 pr-10 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F1F5F9]"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {(formError || authError) && (
              <p className="rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {formError || authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#060D1F] transition-colors hover:bg-[#F1F5F9] disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Player Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setPlayerMode('register')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#A855F7]/50 bg-[#060D1F] px-4 py-2.5 text-sm font-semibold text-[#C084FC] transition-colors hover:bg-[#101E3D]"
            >
              <UserPlus className="h-4 w-4" />
              Player Registration
            </button>
          </form>
        ) : (
          <form onSubmit={handlePlayerRegisterSubmit} className="mt-5 space-y-3">
            {renderProfileFields(true)}

            <div className="border-t border-[#18284B] pt-3 space-y-3">
              <label className="block">
                <span className="mb-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                  <Mail className="h-3.5 w-3.5 text-[#C084FC]" />
                  Email Address
                </span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 flex items-center gap-1.5 text-xs text-[#CBD5E1]">
                  <Lock className="h-3.5 w-3.5 text-[#C084FC]" />
                  Create Password
                </span>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                    minLength={6}
                    maxLength={64}
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 pr-10 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F1F5F9]"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Confirm Password</span>
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  minLength={6}
                  maxLength={64}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
              </label>
            </div>

            {(formError || authError) && (
              <p className="rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {formError || authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#060D1F] hover:bg-[#F1F5F9] disabled:opacity-60"
            >
              {submitting ? 'Registering...' : 'Create Account & Register'}
            </button>

            <button
              type="button"
              onClick={() => setPlayerMode('login')}
              className="w-full pt-1 text-center text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              Already registered? Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
