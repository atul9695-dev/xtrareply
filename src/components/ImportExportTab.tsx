import React, { useState } from 'react';
import { Download, Upload, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { Category, Template } from '../types';
import { normalizeShortcode, parseCSV } from '../utils/templates';

interface ImportExportTabProps {
  categories: Category[];
  templates: Template[];
  agentName: string;
  onBulkImport: (
    rows: Array<Omit<Template, 'id' | 'usage_count' | 'status' | 'created_at' | 'updated_at'>>
  ) => Promise<number>;
  onNotify: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const ImportExportTab: React.FC<ImportExportTabProps> = ({
  categories,
  templates,
  agentName,
  onBulkImport,
  onNotify,
}) => {
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const resolveCategoryId = (rawName: string): string => {
    const clean = rawName.trim().toLowerCase();
    const matched = categories.find(
      (c) => c.name.toLowerCase() === clean || c.id.toLowerCase() === clean
    );
    return matched?.id ?? categories[categories.length - 1]?.id ?? 'cat-general';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportedCount(null);

    try {
      const text = await file.text();
      let payload: Array<
        Omit<Template, 'id' | 'usage_count' | 'status' | 'created_at' | 'updated_at'>
      > = [];

      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text) as
          | Template[]
          | { templates?: Template[] };
        const arr = Array.isArray(parsed) ? parsed : parsed.templates ?? [];
        payload = arr
          .filter((item) => item.title && (item.body_hinglish || item.body_english))
          .map((item) => ({
            title: String(item.title).trim(),
            shortcode: normalizeShortcode(item.shortcode || ''),
            category_id: resolveCategoryId(item.category_id || ''),
            body_hinglish: String(item.body_hinglish || '').trim(),
            body_english: String(item.body_english || '').trim(),
            tags: Array.isArray(item.tags) ? item.tags : [],
            is_pinned: Boolean(item.is_pinned),
            is_verified: Boolean(item.is_verified),
            created_by: item.created_by || agentName,
            updated_by: agentName,
          }));
      } else {
        // CSV format: title,shortcode,category,body_hinglish,body_english,tags
        const rows = parseCSV(text);
        const startIdx =
          rows[0]?.[0]?.toLowerCase().includes('title') ? 1 : 0;

        for (let i = startIdx; i < rows.length; i++) {
          const [title = '', shortcode = '', category = '', hinglish = '', english = '', tags = ''] =
            rows[i];
          if (!title.trim() || (!hinglish.trim() && !english.trim())) continue;
          payload.push({
            title: title.trim(),
            shortcode: normalizeShortcode(shortcode),
            category_id: resolveCategoryId(category),
            body_hinglish: hinglish.trim(),
            body_english: english.trim(),
            tags: tags
              .split('|')
              .map((t) => t.trim())
              .filter(Boolean),
            is_pinned: false,
            is_verified: false,
            created_by: agentName,
            updated_by: agentName,
          });
        }
      }

      if (payload.length === 0) {
        onNotify('No valid templates found in file.', 'error');
        return;
      }

      const count = await onBulkImport(payload);
      setImportedCount(count);
      onNotify(`Imported ${count} templates live to workspace!`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to parse import file.',
        'error'
      );
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleExportJson = () => {
    const data = {
      exported_at: new Date().toISOString(),
      app: 'XtraReply — Team Support Quick-Reply Desk',
      categories,
      templates,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xtrareply-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup JSON downloaded!', 'success');
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      'title,shortcode,category,body_hinglish,body_english,tags',
      '"Bulk Order Inquiry","/bulk","Greeting & General Support","Namaste {Name}, bulk orders ke liye apni quantity aur product details share karein.","Hello {Name}, for bulk orders please share your required quantity and product details.","Bulk|Wholesale"',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xtrareply-sample-import.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Bulk Import */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-base text-slate-900">Bulk Import (CSV / JSON)</h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Upload your company Excel/CSV sheet or a previous JSON backup. Imported templates go{' '}
          <span className="font-semibold text-slate-800">live immediately</span> with{' '}
          <code className="bg-slate-100 px-1 rounded">Added by: {agentName}</code>.
        </p>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 space-y-1">
          <div className="font-semibold text-slate-700">CSV Columns Order:</div>
          <code className="block text-[10px] text-indigo-700 break-all">
            title,shortcode,category,body_hinglish,body_english,tags
          </code>
          <div>Separate multiple tags in CSV using <code className="bg-white px-1 rounded">|</code></div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer shadow-xs">
            <Upload className="w-3.5 h-3.5" />
            <span>{importing ? 'Importing...' : 'Choose CSV or JSON File'}</span>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileUpload}
              disabled={importing}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium px-3 py-2.5 rounded-xl cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Download Sample CSV
          </button>
        </div>

        {importedCount !== null && (
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Successfully imported {importedCount} templates!
          </div>
        )}
      </div>

      {/* JSON Backup */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Download className="w-5 h-5 text-emerald-600" />
          <h2 className="font-bold text-base text-slate-900">Full JSON Backup</h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Download a complete snapshot of all categories and{' '}
          <span className="font-semibold text-slate-800">{templates.length} templates</span>{' '}
          (including Hinglish/English texts, shortcodes, usage counts, and attribution).
        </p>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 flex items-center justify-between">
          <span>Active Templates: {templates.filter((t) => t.status === 'active').length}</span>
          <span>Archived: {templates.filter((t) => t.status === 'archived').length}</span>
        </div>

        <button
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          Download Full JSON Backup
        </button>
      </div>
    </div>
  );
};
