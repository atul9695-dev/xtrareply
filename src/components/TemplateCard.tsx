import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Copy,
  Pin,
  Star,
  History,
  CheckCircle2,
  Pencil,
  Trash2,
  ListPlus,
  Check,
  Sparkles,
} from 'lucide-react';
import { Category, LanguageMode, Template } from '../types';
import {
  CATEGORY_COLOR_MAP,
  extractPlaceholders,
  fillPlaceholders,
  getTemplateBody,
} from '../utils/templates';

interface TemplateCardProps {
  template: Template;
  category?: Category;
  preferredLang: LanguageMode;
  searchQuery: string;
  intentReason?: string;
  autoContextValues: Record<string, string>;
  compactMode: boolean;
  isKeyboardSelected: boolean;
  isQueued: boolean;
  isFavorite: boolean;
  justCopiedId: string | null;
  onCopy: (template: Template, lang: LanguageMode) => void;
  onDirectCopy: (template: Template, lang: LanguageMode) => void;
  onQueueToggle: (template: Template, lang: LanguageMode) => void;
  onEdit: (template: Template) => void;
  onViewHistory: (template: Template) => void;
  onTogglePin: (template: Template) => void;
  onToggleFavorite: (templateId: string) => void;
  onArchive: (template: Template) => void;
  onSelectCategory: (categoryId: string) => void;
}

function renderHighlightedAndVariables(text: string, query: string): React.ReactNode {
  const clean = query.trim();
  const tokenRegex =
    clean.length >= 2
      ? new RegExp(
          `(\\{[a-zA-Z0-9_]+\\}|${clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`,
          'gi'
        )
      : /(\{[a-zA-Z0-9_]+\})/g;

  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^\{[a-zA-Z0-9_]+\}$/.test(part)) {
      return (
        <span
          key={idx}
          className="inline-block font-mono text-[12px] font-semibold text-[#4F46E5] bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.2 rounded-md mx-0.5"
        >
          {part}
        </span>
      );
    }
    if (clean.length >= 2 && part.toLowerCase() === clean.toLowerCase()) {
      return (
        <mark key={idx} className="bg-amber-200/85 text-slate-900 rounded px-0.5">
          {part}
        </mark>
      );
    }
    return part;
  });
}

export const TemplateCard: React.FC<TemplateCardProps> = ({
  template,
  category,
  preferredLang,
  searchQuery,
  intentReason,
  autoContextValues,
  compactMode,
  isKeyboardSelected,
  isQueued,
  isFavorite,
  justCopiedId,
  onCopy,
  onDirectCopy,
  onQueueToggle,
  onEdit,
  onViewHistory,
  onTogglePin,
  onToggleFavorite,
  onArchive,
  onSelectCategory,
}) => {
  const [cardLangOverride, setCardLangOverride] = useState<LanguageMode | null>(null);
  const copyBtnRef = useRef<HTMLButtonElement>(null);
  const activeLang = cardLangOverride ?? preferredLang;
  const rawBody = getTemplateBody(template, activeLang);
  const previewBody = fillPlaceholders(rawBody, autoContextValues);
  const remainingPlaceholders = extractPlaceholders(previewBody);
  const hasBothLangs =
    Boolean(template.body_hinglish.trim()) && Boolean(template.body_english.trim());
  const colorStyle = CATEGORY_COLOR_MAP[category?.color ?? 'slate'];
  const isCopied = justCopiedId === template.id;
  const revisionCount = template.history?.length ?? 0;

  useEffect(() => {
    if (isCopied && copyBtnRef.current) {
      gsap.fromTo(
        copyBtnRef.current,
        { scale: 1.12 },
        { scale: 1, duration: 0.35, ease: 'back.out(2)' }
      );
    }
  }, [isCopied]);

  return (
    <article
      className={`tpl-card-anim group flex flex-col justify-between rounded-2xl bg-white border transition-all duration-200 hover:-translate-y-0.5 ${
        isKeyboardSelected
          ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-md'
          : 'border-slate-200/90 hover:border-indigo-200 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_-10px_rgba(79,70,229,0.16)]'
      } ${compactMode ? 'p-3.5' : 'p-5'}`}
    >
      <div>
        {/* Top Meta Row */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {category && (
              <button
                onClick={() => onSelectCategory(category.id)}
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border cursor-pointer hover:opacity-85 truncate ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${colorStyle.dot}`} />
                <span className="truncate">{category.name}</span>
              </button>
            )}

            {template.is_verified && (
              <span
                title="Verified Official Reply"
                className="inline-flex items-center text-emerald-600 shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            )}

            {intentReason && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-full shrink-0">
                <Sparkles className="w-2.5 h-2.5" />
                {intentReason}
              </span>
            )}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {hasBothLangs && (
              <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5 text-[10px] font-bold mr-1">
                <button
                  onClick={() => setCardLangOverride('hinglish')}
                  className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                    activeLang === 'hinglish'
                      ? 'bg-white text-[#4F46E5] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  HIN
                </button>
                <button
                  onClick={() => setCardLangOverride('english')}
                  className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                    activeLang === 'english'
                      ? 'bg-white text-[#4F46E5] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  ENG
                </button>
              </div>
            )}

            {/* Personal Favorite ⭐ */}
            <button
              onClick={() => onToggleFavorite(template.id)}
              title={isFavorite ? 'Remove from My Favorites ⭐' : 'Add to My Favorites ⭐ (Personal)'}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                isFavorite
                  ? 'text-amber-500 bg-amber-50'
                  : 'text-slate-300 hover:text-amber-500 hover:bg-amber-50/70'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-amber-400' : ''}`} />
            </button>

            {/* Shared Team Pin */}
            <button
              onClick={() => onTogglePin(template)}
              title={
                template.is_pinned
                  ? 'Team Pinned (Shared across team)'
                  : 'Pin for entire team'
              }
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                template.is_pinned
                  ? 'text-[#4F46E5] bg-indigo-50'
                  : 'text-slate-300 hover:text-[#4F46E5] hover:bg-indigo-50/70'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>

            {/* Edit History */}
            <button
              onClick={() => onViewHistory(template)}
              title={
                revisionCount > 0
                  ? `Edit History (${revisionCount} previous versions)`
                  : 'View Edit History'
              }
              className={`relative p-1.5 rounded-lg transition cursor-pointer ${
                revisionCount > 0
                  ? 'text-slate-500 hover:text-[#4F46E5] hover:bg-indigo-50'
                  : 'text-slate-300 group-hover:text-slate-400 hover:!text-[#4F46E5] hover:bg-indigo-50'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              {revisionCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#4F46E5] text-white text-[9px] font-bold flex items-center justify-center">
                  {revisionCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onEdit(template)}
              title="Edit Reply"
              className="p-1.5 rounded-lg text-slate-300 group-hover:text-slate-500 hover:!text-[#4F46E5] hover:bg-indigo-50 transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => onArchive(template)}
              title="Move to Trash"
              className="p-1.5 rounded-lg text-slate-300 group-hover:text-slate-500 hover:!text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Title + Shortcode */}
        <div className="flex flex-wrap items-center gap-2 mb-2.5">
          <h3 className="font-display font-bold text-slate-900 text-[15px] leading-snug">
            {template.title}
          </h3>
          {template.shortcode && (
            <span className="font-mono text-[11px] font-semibold text-[#4F46E5] bg-indigo-50/90 px-2 py-0.5 rounded-md">
              {template.shortcode}
            </span>
          )}
        </div>

        {/* High-Readability Message Box with Direct 1-Click Copy Icon */}
        <div
          className={`relative rounded-xl bg-[#F8FAFC] border border-slate-200/70 pl-3.5 pr-11 py-3 text-slate-700 whitespace-pre-wrap leading-[1.6] ${
            compactMode ? 'text-[12.5px]' : 'text-[13.5px]'
          }`}
        >
          <button
            type="button"
            onClick={() => onDirectCopy(template, activeLang)}
            title="Direct Copy (copy message immediately without opening Fill popup)"
            aria-label={`Direct copy ${template.title}`}
            className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg border transition cursor-pointer shadow-2xs ${
              isCopied
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white/95 border-slate-200 text-slate-400 hover:text-[#4F46E5] hover:border-indigo-300 hover:bg-indigo-50/60'
            }`}
          >
            {isCopied ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
          {renderHighlightedAndVariables(previewBody, searchQuery)}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="text-[11px] text-slate-400 font-medium truncate">
          Added by <span className="text-slate-600 font-semibold">{template.created_by}</span>
          {template.usage_count > 0 && <span> · {template.usage_count} uses</span>}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onQueueToggle(template, activeLang)}
            title={isQueued ? 'Remove from Combiner Queue' : 'Combine with another reply'}
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl border transition cursor-pointer ${
              isQueued
                ? 'bg-violet-50 border-violet-300 text-violet-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <ListPlus className="w-3.5 h-3.5" />
            <span>{isQueued ? 'Queued' : 'Combine'}</span>
          </button>

          <button
            ref={copyBtnRef}
            onClick={() => onCopy(template, activeLang)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-xl transition cursor-pointer shadow-xs ${
              isCopied
                ? 'bg-emerald-600 text-white shadow-emerald-500/20'
                : 'bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-indigo-500/20'
            }`}
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Zapped!
              </>
            ) : remainingPlaceholders.length > 0 ? (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Fill &amp; Copy
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Reply
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
