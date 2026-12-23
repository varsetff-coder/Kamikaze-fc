import React, { useRef, useState } from 'react';
import { Camera, Trash2, X } from 'lucide-react';
import { MemberProfile, PositionGroup } from '../types';
import { POSITIONS_CATALOG } from '../data/seed';
import { compressImageFile } from '../utils/storage';
import { Avatar } from './Avatar';

interface ProfileModalProps {
  member: MemberProfile;
  onClose: () => void;
  onSave: (updates: {
    name: string;
    age: number;
    jerseyNumber: number;
    position: string;
    positionGroup: PositionGroup;
    phone?: string;
    photoDataUrl?: string;
  }) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ member, onClose, onSave }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone || '');
  const [age, setAge] = useState(String(member.age || 22));
  const [jerseyNumber, setJerseyNumber] = useState(String(member.jerseyNumber ?? 10));
  const [position, setPosition] = useState(member.position);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(member.photoDataUrl);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5 MB.');
      return;
    }
    setError(null);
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
      setError('Could not process photo. Try another image.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedAge = parseInt(age, 10);
    const parsedJersey = parseInt(jerseyNumber, 10);
    const trimmedPhone = phone.trim().replace(/\s+/g, ' ');

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      setError('Please enter your full name.');
      return;
    }
    if (trimmedPhone) {
      const digits = trimmedPhone.replace(/\D/g, '');
      if (!/^\+?[0-9\s()-]+$/.test(trimmedPhone) || digits.length < 6 || digits.length > 15) {
        setError('Please enter a valid contact number.');
        return;
      }
    }
    if (Number.isNaN(parsedAge) || parsedAge < 12 || parsedAge > 65) {
      setError('Age must be between 12 and 65.');
      return;
    }
    if (Number.isNaN(parsedJersey) || parsedJersey < 0 || parsedJersey > 99) {
      setError('Jersey number must be between 0 and 99.');
      return;
    }

    const posEntry = POSITIONS_CATALOG.find((p) => p.label === position);
    onSave({
      name: trimmedName,
      age: parsedAge,
      jerseyNumber: parsedJersey,
      position,
      positionGroup: posEntry ? posEntry.group : member.positionGroup,
      phone: trimmedPhone || undefined,
      photoDataUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Player Profile"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#1E315C] bg-[#0B152D] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#18284B] pb-4">
          <h2 className="font-display text-2xl font-bold tracking-wide text-[#F1F5F9]">
            {member.role === 'manager' ? 'Edit Manager Profile' : 'Edit Player Profile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-[#101E3D] hover:text-[#F1F5F9]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="flex items-center gap-4">
            <Avatar
              name={name || member.name}
              photoDataUrl={photoDataUrl}
              jerseyNumber={parseInt(jerseyNumber, 10) || 0}
              size="lg"
              ring={member.role === 'manager' ? 'gold' : 'crimson'}
            />
            <div className="min-w-0 space-y-1.5">
              <p className="truncate text-sm font-semibold text-[#F1F5F9]">{name || member.name}</p>
              {member.email && <p className="truncate text-xs text-[#94A3B8]">{member.email}</p>}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={photoLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E315C] bg-[#060D1F] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#A855F7] disabled:opacity-60"
                >
                  <Camera className="h-3.5 w-3.5 text-[#C084FC]" />
                  {photoLoading ? 'Processing...' : photoDataUrl ? 'Change Photo' : 'Upload Photo'}
                </button>
                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(undefined)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-[#FCA5A5] hover:bg-[#C42838]/15"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Full Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={60}
                className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                Contact Number
              </span>
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                maxLength={20}
                className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] tabular-nums focus:border-[#A855F7] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Age</span>
              <input
                type="number"
                min={12}
                max={65}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
                className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] tabular-nums focus:border-[#A855F7] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                Jersey Number
              </span>
              <input
                type="number"
                min={0}
                max={99}
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value)}
                required
                className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] tabular-nums focus:border-[#A855F7] focus:outline-none"
              />
            </label>

            {member.role === 'player' && (
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  Primary Position
                </span>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                >
                  {POSITIONS_CATALOG.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-3.5 py-2 text-xs text-[#FCA5A5]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#18284B] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1E315C] px-4 py-2 text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#101E3D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-[#060D1F] transition-colors hover:bg-[#F1F5F9]"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
