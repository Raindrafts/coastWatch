import React, { useCallback, useEffect, useState } from 'react';
import {
  AuditEvent,
  Incident,
  Report,
  ReviewStatus,
  SocialPost,
  SuggestedReportMatch
} from '@coastwatch/contracts';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  History,
  Layers,
  Link as LinkIcon,
  Megaphone,
  Search,
  Sparkles,
  Unlink
} from 'lucide-react';
import { BroadcastModal } from './BroadcastModal.js';
import { AuditTimeline } from '../../components/AuditTimeline.js';
import { ReportDetailModal } from '../reports/ReportDetailModal.js';

interface IncidentListProps {
  currentRole: string;
}

export const IncidentList: React.FC<IncidentListProps> = ({ currentRole }) => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [incidentDetails, setIncidentDetails] = useState<{
    incident: Incident;
    reports: Report[];
    socialPosts: SocialPost[];
  } | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestedReportMatch[]>([]);
  const [incidentAudits, setIncidentAudits] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');

  // Linking & Feedback
  const [linkingReportId, setLinkingReportId] = useState('');
  const [linkReason, setLinkReason] = useState('');
  const [linkFeedback, setLinkFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Modals
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const [inspectReportPublicId, setInspectReportPublicId] = useState<string | null>(null);

  const canManage = currentRole === 'reviewer' || currentRole === 'admin';

  const fetchIncidents = useCallback(() => {
    setLoading(true);
    fetch('/api/incidents')
      .then((res) => res.json())
      .then((json) => {
        if (json.data) {
          setIncidents(json.data);
          setSelectedIncident((prev) => {
            if (!prev && json.data.length > 0) return json.data[0];
            if (prev) {
              const refreshed = (json.data as Incident[]).find((i) => i.id === prev.id);
              return refreshed || prev;
            }
            return prev;
          });
        }
      })
      .catch((err) => console.error('Error fetching incidents:', err))
      .finally(() => setLoading(false));
  }, []);

  const fetchSelectedExtras = useCallback((publicId: string) => {
    Promise.all([
      fetch(`/api/incidents/${publicId}`).then((res) => res.json()),
      fetch(`/api/incidents/${publicId}/suggestions`).then((res) => res.json()),
      fetch(`/api/incidents/${publicId}/audit`).then((res) => res.json())
    ])
      .then(([detailJson, sugJson, auditJson]) => {
        if (detailJson.data) setIncidentDetails(detailJson.data);
        if (sugJson.data) setSuggestions(sugJson.data);
        if (auditJson.data) setIncidentAudits(auditJson.data);
      })
      .catch((err) => console.error('Error fetching incident detail:', err));
  }, []);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  useEffect(() => {
    if (!selectedIncident) return;
    fetchSelectedExtras(selectedIncident.publicId);
  }, [selectedIncident, fetchSelectedExtras]);

  const linkReportById = (reportId: string, reason: string) => {
    if (!selectedIncident || !reportId.trim()) return;
    setBusyActionId(reportId);
    setLinkFeedback(null);

    fetch(`/api/incidents/${selectedIncident.publicId}/link-report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CoastWatch-Role': currentRole
      },
      body: JSON.stringify({
        reportId: reportId.trim(),
        reason: reason.trim() || 'Reviewer manual association'
      })
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.ok) {
          setLinkFeedback({
            type: 'success',
            message: `Report ${reportId} linked to ${selectedIncident.publicId}.`
          });
          setLinkingReportId('');
          setLinkReason('');
          fetchIncidents();
          fetchSelectedExtras(selectedIncident.publicId);
        } else {
          setLinkFeedback({
            type: 'error',
            message: json.error?.message || 'Failed to link report'
          });
        }
      })
      .catch((err) => setLinkFeedback({ type: 'error', message: `Network error: ${err}` }))
      .finally(() => setBusyActionId(null));
  };

  const handleLinkReport = (e: React.FormEvent) => {
    e.preventDefault();
    linkReportById(linkingReportId, linkReason);
  };

  const handleUnlinkReport = (report: Report) => {
    if (!selectedIncident) return;
    setBusyActionId(report.id);
    setLinkFeedback(null);

    fetch(`/api/incidents/${selectedIncident.publicId}/unlink-report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CoastWatch-Role': currentRole
      },
      body: JSON.stringify({
        reportId: report.id,
        reason: `Removed from ${selectedIncident.publicId} by ${currentRole}`
      })
    })
      .then(async (res) => {
        const json = await res.json();
        if (res.ok) {
          setLinkFeedback({
            type: 'success',
            message: `Report ${report.publicId} unlinked from ${selectedIncident.publicId}.`
          });
          fetchIncidents();
          fetchSelectedExtras(selectedIncident.publicId);
        } else {
          setLinkFeedback({
            type: 'error',
            message: json.error?.message || 'Failed to unlink report'
          });
        }
      })
      .catch((err) => setLinkFeedback({ type: 'error', message: `Network error: ${err}` }))
      .finally(() => setBusyActionId(null));
  };

  const handleStatusChange = (newStatus: 'investigating' | 'confirmed' | 'dismissed') => {
    if (!selectedIncident) return;
    fetch(`/api/incidents/${selectedIncident.publicId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-CoastWatch-Role': currentRole
      },
      body: JSON.stringify({
        reviewStatus: newStatus,
        reason: `Status updated by ${currentRole} in incident workflow`
      })
    })
      .then(async (res) => {
        if (res.ok) {
          fetchIncidents();
          fetchSelectedExtras(selectedIncident.publicId);
        }
      })
      .catch((err) => console.error('Error updating status:', err));
  };

  const filteredIncidents = incidents.filter((inc) => {
    const matchesStatus = statusFilter === 'all' || inc.reviewStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      inc.title.toLowerCase().includes(q) ||
      inc.publicId.toLowerCase().includes(q) ||
      (inc.location?.placeName || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Incidents Master List */}
      <div className="lg:col-span-1 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600" />
            Active Incident Clusters ({filteredIncidents.length})
          </h3>
          <span className="text-[11px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-mono">
            Auto-Grouped
          </span>
        </div>

        {/* Search & Status Filter */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Filter incidents by ID or area..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:ring-1 focus:ring-sky-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['all', 'confirmed', 'investigating', 'unreviewed', 'dismissed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize transition ${
                  statusFilter === st
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="p-4 bg-slate-100 rounded-xl animate-pulse text-xs text-slate-500">
            Loading clusters...
          </div>
        )}

        <div className="space-y-2">
          {filteredIncidents.map((inc) => {
            const isSelected = selectedIncident?.id === inc.id;
            return (
              <div
                key={inc.id}
                onClick={() => setSelectedIncident(inc)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 border-sky-300 shadow-sm ring-1 ring-sky-400'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-mono font-bold text-sky-800">{inc.publicId}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      inc.reviewStatus === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : inc.reviewStatus === 'investigating'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {inc.reviewStatus}
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-slate-900 mb-1 line-clamp-1">{inc.title}</h4>
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span>{inc.reportIds.length} Reports</span>
                  <span>•</span>
                  <span>{inc.socialPostIds.length} Social Signals</span>
                  {inc.priorityScore && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-rose-600">Priority: {inc.priorityScore}</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {!loading && filteredIncidents.length === 0 && (
            <div className="p-4 bg-white border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
              No incident clusters match this filter.
            </div>
          )}
        </div>
      </div>

      {/* Incident Detail and Link Manager */}
      <div className="lg:col-span-2 space-y-4">
        {selectedIncident ? (
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                    {selectedIncident.publicId}
                  </span>
                  <h3 className="font-bold text-base text-slate-900">{selectedIncident.title}</h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Location: {selectedIncident.location?.placeName || 'Multi-point coastal area'}
                </p>
              </div>

              {/* Actions: Broadcast & Status */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBroadcastOpen(true)}
                  className="px-3 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-sm transition flex items-center gap-1.5"
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Public Broadcast</span>
                </button>

                {canManage && (
                  <>
                    <button
                      onClick={() => handleStatusChange('confirmed')}
                      className="px-2.5 py-1 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                    >
                      Confirm Incident
                    </button>
                    <button
                      onClick={() => handleStatusChange('investigating')}
                      className="px-2.5 py-1 text-xs font-medium bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition"
                    >
                      Investigating
                    </button>
                    <button
                      onClick={() => handleStatusChange('dismissed')}
                      className="px-2.5 py-1 text-xs font-medium bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition"
                    >
                      Dismiss
                    </button>
                  </>
                )}
              </div>
            </div>

            {linkFeedback && (
              <div
                className={`p-2.5 rounded-lg text-xs border ${
                  linkFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {linkFeedback.message}
              </div>
            )}

            {/* Incident Priority Reasons */}
            {selectedIncident.priorityReasons && selectedIncident.priorityReasons.length > 0 && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg text-xs">
                <div className="font-semibold text-rose-800 flex items-center gap-1.5 mb-1">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Prioritization Rationale (Score: {selectedIncident.priorityScore}/100)
                </div>
                <ul className="list-disc list-inside text-rose-700 space-y-0.5">
                  {selectedIncident.priorityReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Linked Reports Section */}
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
                Correlated Citizen Reports ({incidentDetails?.reports.length || 0})
              </h4>
              <div className="space-y-2">
                {incidentDetails?.reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs flex justify-between items-start gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <button
                          type="button"
                          onClick={() => setInspectReportPublicId(rep.publicId)}
                          className="font-mono text-[10px] bg-sky-100 hover:bg-sky-200 text-sky-900 px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-1 transition"
                        >
                          <span>{rep.publicId}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectReportPublicId(rep.publicId)}
                          className="font-semibold text-slate-800 hover:text-sky-700 text-left truncate"
                        >
                          {rep.title}
                        </button>
                        {rep.evidence && rep.evidence.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                            <Camera className="w-2.5 h-2.5" />
                            {rep.evidence.length}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-600 text-[11px] line-clamp-1">{rep.description}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                        {rep.status}
                      </span>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleUnlinkReport(rep)}
                          disabled={busyActionId === rep.id}
                          title="Unlink report from cluster"
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {(!incidentDetails?.reports || incidentDetails.reports.length === 0) && (
                  <p className="text-xs text-slate-400 italic">No reports linked yet.</p>
                )}
              </div>
            </div>

            {/* Suggested Candidate Reports to Link */}
            <div className="bg-sky-50/60 border border-sky-200 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                  Suggested Report Associations ({suggestions.length})
                </h4>
                <span className="text-[10px] text-sky-700 bg-white px-2 py-0.5 rounded border border-sky-200">
                  Advisory Similarity • Requires Human Confirmation
                </span>
              </div>

              {suggestions.length > 0 ? (
                <div className="space-y-2">
                  {suggestions.slice(0, 4).map(({ report, matchScore, distanceKm, reasons }) => (
                    <div
                      key={report.id}
                      className="p-2.5 bg-white rounded-lg border border-sky-200/80 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectReportPublicId(report.publicId)}
                            className="font-mono text-[10px] font-bold bg-slate-100 hover:bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded"
                          >
                            {report.publicId}
                          </button>
                          <span className="font-bold text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                            {matchScore}% match
                          </span>
                          {distanceKm !== null && (
                            <span className="text-[10px] font-mono text-slate-500">{distanceKm} km away</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setInspectReportPublicId(report.publicId)}
                            className="font-semibold text-slate-900 hover:text-sky-700 truncate text-left"
                          >
                            {report.title}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {reasons.map((r, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-slate-50 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => linkReportById(report.publicId, `Advisory match (${reasons.join(', ')})`)}
                          disabled={busyActionId === report.publicId}
                          className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition shrink-0"
                        >
                          <LinkIcon className="w-3 h-3" />
                          <span>{busyActionId === report.publicId ? 'Linking...' : 'Link Report'}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  No unlinked candidate reports meet similarity thresholds for this cluster.
                </p>
              )}
            </div>

            {/* Linked Social Signals Section */}
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
                Associated Social Signals ({incidentDetails?.socialPosts.length || 0})
              </h4>
              <div className="space-y-2">
                {incidentDetails?.socialPosts.map((post) => (
                  <div key={post.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                      <span className="font-semibold capitalize text-sky-700">Platform: {post.platform}</span>
                      <span>Sentiment: {post.sentiment || 'neutral'}</span>
                    </div>
                    <p className="text-slate-800 text-[11px] italic">"{post.text}"</p>
                  </div>
                ))}
                {(!incidentDetails?.socialPosts || incidentDetails.socialPosts.length === 0) && (
                  <p className="text-xs text-slate-400 italic">No social posts currently linked.</p>
                )}
              </div>
            </div>

            {/* Associate Another Report Manually */}
            {canManage && (
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-sky-600" />
                  Manually Link Report by ID
                </h4>
                <form onSubmit={handleLinkReport} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Report Public ID (e.g. RPT-000003)"
                    value={linkingReportId}
                    onChange={(e) => setLinkingReportId(e.target.value)}
                    className="p-2 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-sky-500 focus:outline-none"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Reason for linking..."
                    value={linkReason}
                    onChange={(e) => setLinkReason(e.target.value)}
                    className="p-2 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-sky-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyActionId === linkingReportId}
                    className="bg-sky-600 text-white rounded text-xs font-semibold py-2 px-3 hover:bg-sky-700 disabled:opacity-50 transition"
                  >
                    Confirm Association
                  </button>
                </form>
              </div>
            )}

            {/* Incident Audit Timeline */}
            <div className="border-t border-slate-100 pt-4 space-y-2.5">
              <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" />
                Incident Cluster Audit Timeline ({incidentAudits.length})
              </h4>
              <AuditTimeline
                events={incidentAudits}
                emptyText="No cluster linking, status, or broadcast events logged yet."
              />
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-400 text-xs">
            Select an incident cluster to view linked citizen reports and social observations.
          </div>
        )}
      </div>

      {selectedIncident && (
        <BroadcastModal
          incident={selectedIncident}
          isOpen={isBroadcastOpen}
          onClose={() => setIsBroadcastOpen(false)}
          currentRole={currentRole}
          onDispatched={() => {
            fetchIncidents();
            fetchSelectedExtras(selectedIncident.publicId);
          }}
        />
      )}

      <ReportDetailModal
        reportPublicId={inspectReportPublicId}
        currentRole={currentRole}
        onClose={() => setInspectReportPublicId(null)}
        onReportUpdated={() => {
          fetchIncidents();
          if (selectedIncident) fetchSelectedExtras(selectedIncident.publicId);
        }}
        onSelectRelatedReport={(publicId) => setInspectReportPublicId(publicId)}
      />
    </div>
  );
};
