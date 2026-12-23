import React, { useState } from 'react';
import { CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ClubRule, MemberProfile } from '../types';

interface RulesViewProps {
  currentUser: MemberProfile;
  rules: ClubRule[];
  onAcknowledgeRules: () => void;
  onAddRule: (title: string, description: string) => void;
  onUpdateRule: (ruleId: string, title: string, description: string) => void;
  onDeleteRule: (ruleId: string) => void;
}

export const RulesView: React.FC<RulesViewProps> = ({
  currentUser,
  rules,
  onAcknowledgeRules,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
}) => {
  const isManager = currentUser.role === 'manager';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const startEdit = (rule: ClubRule) => {
    setEditingId(rule.id);
    setEditTitle(rule.title);
    setEditDesc(rule.description);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editTitle.trim() || !editDesc.trim()) return;
    onUpdateRule(editingId, editTitle.trim(), editDesc.trim());
    setEditingId(null);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;
    onAddRule(newTitle.trim(), newDesc.trim());
    setNewTitle('');
    setNewDesc('');
    setAdding(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#F8FAFC] sm:text-4xl">
            Club Rules & Standards
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Official 2026 expectations for every Kamikaze FC squad member.
          </p>
        </div>

        {isManager ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#060D1F] transition-colors hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Rule
          </button>
        ) : currentUser.rulesAcknowledged ? (
          <div className="inline-flex items-center gap-2 text-sm font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Acknowledged for 2026 season
          </div>
        ) : (
          <button
            type="button"
            onClick={onAcknowledgeRules}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#060D1F] transition-colors hover:bg-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="h-4 w-4" />
            Acknowledge Club Rules
          </button>
        )}
      </div>

      {isManager && adding && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-[#A855F7]/40 bg-[#0B152D] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#F1F5F9]">New Club Rule</h2>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="text-[#94A3B8] hover:text-[#F1F5F9]"
              aria-label="Cancel new rule"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Rule title"
            required
            maxLength={80}
            className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
          />
          <textarea
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Clear explanation for players..."
            required
            rows={3}
            maxLength={400}
            className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-lg border border-[#1E315C] px-4 py-2 text-xs font-medium text-[#CBD5E1]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#060D1F] hover:bg-[#F1F5F9]"
            >
              Save Rule
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-[#18284B] rounded-xl border border-[#18284B] bg-[#0B152D]">
        {rules.map((rule) => {
          const isEditing = editingId === rule.id;
          return (
            <article key={rule.id} className="p-6">
              {isEditing ? (
                <form onSubmit={handleSaveEdit} className="space-y-3">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                  />
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows={3}
                    required
                    className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#A855F7] focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-[#1E315C] px-3.5 py-1.5 text-xs font-medium text-[#CBD5E1]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#060D1F]"
                    >
                      Update
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex gap-5">
                    <span className="font-display text-2xl font-bold text-[#C084FC] tabular-nums shrink-0 leading-tight">
                      {rule.number}.
                    </span>
                    <div>
                      <h2 className="text-base font-semibold text-[#F1F5F9]">{rule.title}</h2>
                      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#94A3B8]">
                        {rule.description}
                      </p>
                    </div>
                  </div>
                  {isManager && (
                    <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                      <button
                        type="button"
                        onClick={() => startEdit(rule)}
                        className="rounded-lg p-2 text-[#94A3B8] transition-colors hover:bg-[#101E3D] hover:text-[#C084FC]"
                        aria-label={`Edit rule ${rule.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRule(rule.id)}
                        className="rounded-lg p-2 text-[#94A3B8] transition-colors hover:bg-[#101E3D] hover:text-[#EE5C6A]"
                        aria-label={`Delete rule ${rule.number}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
