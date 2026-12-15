import React, { useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OfficialSquareCard } from '../ui/SquareCard';
import type { OfficialItem } from '../../types/app';

export function OfficialPortalWorkspace({
  mode,
}: {
  mode: 'scheme' | 'job' | 'scholarship' | 'all';
}) {
  const { officialItems, externalLinks, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [selectedItem, setSelectedItem] = useState<OfficialItem | null>(null);

  const scopedItems = useMemo(() => {
    return officialItems.filter((item) => {
      if (mode === 'scheme') return item.item_type === 'scheme' || (item.item_type === 'notification' && item.category.toLowerCase().includes('scheme'));
      if (mode === 'job') return item.item_type === 'job' || (item.item_type === 'notification' && item.category.toLowerCase().includes('job'));
      if (mode === 'scholarship') return item.item_type === 'scholarship' || (item.item_type === 'notification' && item.category.toLowerCase().includes('education'));
      return true;
    });
  }, [officialItems, mode]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    scopedItems.forEach((i) => set.add(i.category));
    return Array.from(set);
  }, [scopedItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedItems.filter((i) => {
      if (selectedCat !== 'All' && i.category !== selectedCat) return false;
      if (!q) return true;
      return `${i.title} ${i.department} ${i.state_region} ${i.category} ${i.overview}`.toLowerCase().includes(q);
    });
  }, [scopedItems, selectedCat, search]);

  return (
    <div className="space-y-6">
      {/* Official Source Transparency Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Verified Official External Redirect Notice</p>
          <p className="mt-0.5 text-amber-900">
            All-in-One Smart Tools is an independent information platform. We never invent deadlines or vacancies. Click any official button below to open the verified <span className="font-mono">.gov.in</span> / <span className="font-mono">.nic.in</span> or institutional portal in a new tab.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by scheme, Bihar, SSC, UPSC, Railway, NSP, or department..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCat(c)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                selectedCat === c ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Detail View */}
      {selectedItem ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-blue-700">
                {selectedItem.category} · {selectedItem.state_region}
              </p>
              <h2 className="font-display text-2xl font-extrabold text-slate-950 mt-1">{selectedItem.title}</h2>
              <p className="text-sm text-slate-600 mt-1">{selectedItem.department}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200"
            >
              Back to List
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm text-slate-700">
            <div className="space-y-3">
              <div><h3 className="font-bold text-slate-900">Overview</h3><p className="mt-1 leading-relaxed">{selectedItem.overview}</p></div>
              {selectedItem.eligibility && <div><h3 className="font-bold text-slate-900">Eligibility</h3><p className="mt-1">{selectedItem.eligibility}</p></div>}
              {selectedItem.benefits && <div><h3 className="font-bold text-slate-900">Benefits</h3><p className="mt-1">{selectedItem.benefits}</p></div>}
              {selectedItem.age_limit && <div><h3 className="font-bold text-slate-900">Age Limit</h3><p className="mt-1">{selectedItem.age_limit}</p></div>}
              {selectedItem.qualification && <div><h3 className="font-bold text-slate-900">Education Qualification</h3><p className="mt-1">{selectedItem.qualification}</p></div>}
            </div>
            <div className="space-y-3">
              {selectedItem.documents_required && <div><h3 className="font-bold text-slate-900">Required Documents</h3><p className="mt-1">{selectedItem.documents_required}</p></div>}
              {selectedItem.application_process && <div><h3 className="font-bold text-slate-900">Application Process</h3><p className="mt-1 whitespace-pre-line">{selectedItem.application_process}</p></div>}
              {selectedItem.application_fee && <div><h3 className="font-bold text-slate-900">Application Fee</h3><p className="mt-1">{selectedItem.application_fee}</p></div>}
              {selectedItem.selection_process && <div><h3 className="font-bold text-slate-900">Selection Process</h3><p className="mt-1">{selectedItem.selection_process}</p></div>}
              {selectedItem.last_date && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs font-semibold text-amber-900">
                  Official Schedule / Last Date: {selectedItem.last_date}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <p className="text-xs font-mono text-slate-500">
              Source: {selectedItem.source_name} · Last Verified: {selectedItem.last_verified_date}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={selectedItem.apply_url || selectedItem.official_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                Apply Online (Official Website) <ExternalLink className="w-4 h-4" />
              </a>
              <a href={selectedItem.official_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200">
                Visit Official Portal <ExternalLink className="w-4 h-4" />
              </a>
              {selectedItem.status_check_url && (
                <a href={selectedItem.status_check_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200">
                  Check Application Status <ExternalLink className="w-4 h-4" />
                </a>
              )}
              {selectedItem.admit_card_url && (
                <a href={selectedItem.admit_card_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-emerald-800 bg-emerald-50 rounded-lg hover:bg-emerald-100">
                  Admit Card Portal <ExternalLink className="w-4 h-4" />
                </a>
              )}
              {selectedItem.result_url && (
                <a href={selectedItem.result_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-indigo-800 bg-indigo-50 rounded-lg hover:bg-indigo-100">
                  Result Portal <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate(`/contact?tab=broken_link&ref=${encodeURIComponent(selectedItem.title)}`)}
                className="px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg ml-auto"
              >
                Report Broken Link
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <OfficialSquareCard key={item.id} item={item} onSelect={setSelectedItem} />
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No verified entries match your current filter.
            </div>
          )}
        </div>
      )}

      {/* Centralized Quick Official External Links */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-slate-900">Verified Official External Portals Directory</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {externalLinks.map((link) => (
            <div key={link.id} className="p-4 border border-slate-200 rounded-xl flex flex-col justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {link.link_type === 'official_govt' ? 'Official Government Portal' : 'Authorized Third-Party Service'} · Verified {link.last_verified_date}
                </p>
                <p className="font-semibold text-sm text-slate-900 mt-1">{link.title}</p>
                <p className="text-xs text-slate-500">{link.department}</p>
              </div>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline pt-1"
              >
                {link.button_label}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
