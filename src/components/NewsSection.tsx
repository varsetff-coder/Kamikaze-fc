import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ClubNewsItem } from '../types';
import { compressImageFile, formatMatchDate } from '../utils/storage';

interface NewsSectionProps {
  isManager: boolean;
  news: ClubNewsItem[];
  onAddNews: (payload: { title: string; summary: string; imageUrl: string }) => Promise<void>;
  onUpdateNews: (
    newsId: string,
    payload: { title: string; summary: string; imageUrl: string }
  ) => Promise<void>;
  onDeleteNews: (newsId: string) => Promise<void>;
}

export const NewsSection: React.FC<NewsSectionProps> = ({
  isManager,
  news,
  onAddNews,
  onUpdateNews,
  onDeleteNews,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedNews, setSelectedNews] = useState<ClubNewsItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ClubNewsItem | null>(null);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openAdd = () => {
    setEditingItem(null);
    setTitle('');
    setSummary('');
    setImageUrl('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (item: ClubNewsItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setSummary(item.summary);
    setImageUrl(item.imageUrl);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Image must be under 10 MB.');
      return;
    }
    setFormError(null);
    setImageBusy(true);
    try {
      let compressed = await compressImageFile(file, 1000, 0.72);
      if (compressed.length > 330000) {
        compressed = await compressImageFile(file, 800, 0.62);
      }
      if (compressed.length > 330000) {
        compressed = await compressImageFile(file, 640, 0.54);
      }
      setImageUrl(compressed);
    } catch {
      setFormError('Could not process image. Try another photo.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSummary = summary.trim();
    if (!imageUrl) {
      setFormError('Please upload a news banner image.');
      return;
    }
    if (!cleanTitle) {
      setFormError('Enter a news headline.');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      if (editingItem) {
        await onUpdateNews(editingItem.id, {
          title: cleanTitle,
          summary: cleanSummary,
          imageUrl,
        });
      } else {
        await onAddNews({
          title: cleanTitle,
          summary: cleanSummary,
          imageUrl,
        });
      }
      setEditorOpen(false);
    } catch {
      setFormError('Could not save news banner. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const scrollByDir = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.85, 260), behavior: 'smooth' });
  };

  return (
    <section className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Newspaper className="h-4 w-4 text-[#C084FC]" />
          <h2 className="font-display text-xl font-bold tracking-wide text-[#F8FAFC] sm:text-2xl">
            Kamikaze Football Club News
          </h2>
          {news.length > 0 && (
            <span className="font-mono text-[11px] font-semibold text-[#94A3B8] tabular-nums">
              ({news.length})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {news.length > 1 && (
            <div className="hidden items-center gap-1 sm:flex">
              <button
                type="button"
                onClick={() => scrollByDir(-1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#18284B] bg-[#0B152D] text-[#CBD5E1] hover:border-[#A855F7]"
                aria-label="Previous news"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByDir(1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#18284B] bg-[#0B152D] text-[#CBD5E1] hover:border-[#A855F7]"
                aria-label="Next news"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {isManager && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#060D1F] hover:bg-[#F1F5F9] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add News
            </button>
          )}
        </div>
      </div>

      {news.length === 0 ? (
        <div className="rounded-2xl border border-[#18284B] bg-[#0B152D] px-5 py-8 text-center">
          <p className="text-sm text-[#94A3B8]">No club news banners posted yet.</p>
          {isManager && (
            <p className="mt-1 text-xs text-[#64748B]">
              Tap &ldquo;Add News&rdquo; to post match updates, announcements, and club banners.
            </p>
          )}
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]"
        >
          {news.map((item) => (
            <article
              key={item.id}
              onClick={() => setSelectedNews(item)}
              className={`group relative cursor-pointer snap-start overflow-hidden rounded-2xl border border-[#18284B] bg-[#0B152D] transition-colors hover:border-[#A855F7]/70 ${
                news.length === 1 ? 'w-full' : 'w-[88%] shrink-0 sm:w-[78%]'
              }`}
            >
              <div className="relative h-44 w-full sm:h-52">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />

                {/* Soft blurred dark fade along the bottom */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 backdrop-blur-[4px] [mask-image:linear-gradient(to_top,black_35%,transparent_100%)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#060D1F] via-[#060D1F]/70 to-transparent"
                />

                {/* Admin edit/delete controls */}
                {isManager && (
                  <div
                    className="absolute right-2.5 top-2.5 flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E315C] bg-[#060D1F]/80 text-[#C084FC] backdrop-blur-md hover:border-[#A855F7]"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteNews(item.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E315C] bg-[#060D1F]/80 text-[#FCA5A5] backdrop-blur-md hover:border-[#C42838]"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Blurred bottom News caption */}
                <div className="absolute inset-x-0 bottom-0 px-4 pb-3.5 pt-6 sm:px-5">
                  <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-[#C084FC]">
                    <span>News</span>
                    <span className="text-[#94A3B8]">·</span>
                    <span className="font-medium normal-case tracking-normal text-[#CBD5E1] tabular-nums">
                      {formatMatchDate(item.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-display mt-0.5 line-clamp-2 text-lg font-bold leading-snug text-[#F8FAFC] sm:text-xl">
                    {item.title}
                  </h3>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Read Full News Modal */}
      {selectedNews && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedNews(null)}
        >
          <div
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#1E315C] bg-[#0B152D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 w-full sm:h-64">
              <img
                src={selectedNews.imageUrl}
                alt={selectedNews.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 backdrop-blur-[4px] [mask-image:linear-gradient(to_top,black_35%,transparent_100%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B152D] via-[#0B152D]/70 to-transparent"
              />
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E315C] bg-[#060D1F]/80 text-[#F1F5F9] backdrop-blur-md hover:border-[#A855F7]"
                aria-label="Close news"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute inset-x-0 bottom-0 px-5 pb-3">
                <span className="text-[11px] font-bold tracking-widest uppercase text-[#C084FC]">
                  News · {formatMatchDate(selectedNews.createdAt)}
                </span>
                <h3 className="font-display mt-0.5 text-2xl font-bold leading-tight text-[#F8FAFC]">
                  {selectedNews.title}
                </h3>
              </div>
            </div>
            <div className="max-h-[45vh] overflow-y-auto px-5 py-4">
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#CBD5E1]">
                {selectedNews.summary || 'Kamikaze Football Club official update.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Admin Add / Edit News Modal */}
      {editorOpen && isManager && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#1E315C] bg-[#0B152D] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
                {editingItem ? 'Edit News Banner' : 'Add Club News Banner'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
                {imageUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-[#18284B]">
                    <img
                      src={imageUrl}
                      alt="News banner preview"
                      className="h-36 w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 backdrop-blur-[3px] bg-gradient-to-t from-[#060D1F]/90 to-transparent"
                    />
                    <span className="absolute bottom-2 left-3 text-[11px] font-bold uppercase tracking-widest text-[#C084FC]">
                      News
                    </span>
                    <button
                      type="button"
                      disabled={imageBusy}
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute right-2 top-2 rounded-lg border border-[#A855F7]/50 bg-[#060D1F]/80 px-2.5 py-1 text-[11px] font-semibold text-[#C084FC] backdrop-blur-md"
                    >
                      {imageBusy ? 'Processing...' : 'Change Image'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={imageBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#1E315C] bg-[#060D1F] text-xs font-medium text-[#CBD5E1] hover:border-[#A855F7]"
                  >
                    <ImagePlus className="h-6 w-6 text-[#C084FC]" />
                    <span>{imageBusy ? 'Processing image...' : 'Upload News Banner Photo'}</span>
                  </button>
                )}
              </div>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Headline</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Match win, tournament news, announcement..."
                  required
                  maxLength={100}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs text-[#CBD5E1]">Details (optional)</span>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Write full news details..."
                  rows={3}
                  maxLength={800}
                  className="w-full rounded-lg border border-[#1E315C] bg-[#060D1F] px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[#A855F7] focus:outline-none"
                />
              </label>

              {formError && (
                <p className="rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-[#1E315C] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#2B4680]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || imageBusy}
                  className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#060D1F] hover:bg-[#F1F5F9] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Publish News'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
