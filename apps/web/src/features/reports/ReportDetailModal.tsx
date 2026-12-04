import React, { useEffect, useState } from 'react';
import { AuditEvent, Report, SocialPost } from '@coastwatch/contracts';
import {
  Camera,
  Clock,
  Layers,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Upload,
  X
} from 'lucide-react';
import { AuditTimeline } from '../../components/AuditTimeline.js';
import { EvidenceGallery } from '../../components/EvidenceGallery.js';

interface ReportDetailModalProps {
  reportPublicId: string | null;
  currentRole: string;
  onClose: () => void;
  onReportUpdated?: () => void;
  onSelectRelatedReport?: (publicId: string) => void;
}

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({
  reportPublicId,
  currentRole,
  onClose,
  onReportUpdated,
  onSelectRelatedReport
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [relatedReports, setRelatedReports] = useState<Report[]>([]);
  const [relatedSocial, setRelatedSocial] = useState<SocialPost[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const loadReportData = (publicId: string) => {
    setLoading(true);
    setError(null);
    Promise.all([
      fetch(`/api/reports/${publicId}`).then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error?.message || 'Failed to load report');
        return json.data;
      }),
      fetch(`/api/reports/${publicId}/audit`).then(async (res) => {
        const json = await res.json();
        return res.ok ? (json.data as AuditEvent[]) : [];
      })
    ])
      .then(([detailData, audits]) => {
        setReport(detailData.report);
        setRelatedReports(detailData.related?.reports || []);
        setRelatedSocial(detailData.related?.socialPosts || []);
        setAuditEvents(audits);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load report details'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!reportPublicId) return;
    setUploadNotice(null);
    loadReportData(reportPublicId);
  }, [reportPublicId]);

  useEffect(() => {
    if (!reportPublicId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reportPublicId, onClose]);

  if (!reportPublicId) return null;

  const handleAttachEvidence = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !report) return;
    e.target.value = '';

    setUploadingPhoto(true);
    setUploadNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const upRes = await fetch('/api/uploads', { method: 'POST', body: formData });
      const upJson = await upRes.json();
      if (!upRes.ok) {
        throw new Error(upJson.error?.message || 'Image upload failed');
      }

      const attachRes = await fetch(`/api/reports/${report.publicId}/evidence`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CoastWatch-Role': currentRole
        },
        body: JSON.stringify({ evidence: [upJson.data.url] })
      });
      const attachJson = await attachRes.json();
      if (!attachRes.ok) {
        throw new Error(attachJson.error?.message || 'Failed to attach evidence');
      }

      setUploadNotice('Evidence photo attached and logged in audit trail.');
      loadReportData(report.publicId);
      if (onReportUpdated) onReportUpdated();
    } catch (err) {
      setUploadNotice(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'under_review':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'rejected':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'needs_information':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-detail-title"
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30 px-2 py-0.5 rounded">
                {reportPublicId}
              </span>
              {report && (
                <>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${statusBadge(
                      report.status
                    )}`}
                  >
                    {report.status.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                    {report.reportedSeverity} severity
                  </span>
                </>
              )}
            </div>
            <h3 id="report-detail-title" className="text-base font-bold text-white">
              {report?.title || 'Loading hazard report...'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
            aria-label="Close report detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading && !report && (
            <div className="p-6 bg-slate-50 rounded-xl text-xs text-slate-500 animate-pulse">
              Loading report dossier, AI explainability, and audit history...
            </div>
          )}

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
              {error}
            </div>
          )}

          {report && (
            <>
              {/* Metadata & Description */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 capitalize">
                    <Layers className="w-3.5 h-3.5" />
                    {report.hazardType.replace('_', ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {report.location
                      ? `${report.location.placeName || 'Coastal point'} (${report.location.latitude.toFixed(
                          4
                        )}, ${report.location.longitude.toFixed(4)})`
                      : 'No coordinates provided'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(report.eventTime || report.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
                  {report.description}
                </div>
              </div>

              {/* Evidence Photos */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    Photographic Evidence ({report.evidence?.length || 0})
                  </h4>
                  {(report.evidence?.length || 0) < 5 && (
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-semibold cursor-pointer transition">
                      <Upload className="w-3 h-3" />
                      <span>{uploadingPhoto ? 'Uploading...' : 'Attach Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleAttachEvidence}
                        disabled={uploadingPhoto}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {uploadNotice && (
                  <div className="text-[11px] bg-sky-50 border border-sky-200 text-sky-800 px-3 py-1.5 rounded-lg">
                    {uploadNotice}
                  </div>
                )}
                <EvidenceGallery evidence={report.evidence || []} />
              </div>

              {/* AI Advisory Classification */}
              {report.aiAnalysis && (
                <div className="bg-gradient-to-br from-indigo-50/70 to-sky-50/70 border border-indigo-200 rounded-xl p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      AI Advisory Triage Classification
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-mono bg-white/80 text-indigo-800 px-2 py-0.5 rounded border border-indigo-200">
                        Predicted: {report.aiAnalysis.hazardType.replace('_', ' ')}
                      </span>
                      <span className="font-mono font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                        {Math.round(report.aiAnalysis.confidence * 100)}% conf.
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-indigo-900">{report.aiAnalysis.explanation}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {report.aiAnalysis.keywords.map((kw, i) => (
                      <span
                        key={i}
                        className="text-[10px] bg-white text-indigo-700 px-2 py-0.5 rounded border border-indigo-200"
                      >
                        #{kw}
                      </span>
                    ))}
                    <span className="text-[10px] text-slate-500 ml-auto">
                      Advisory only • Model: {report.aiAnalysis.modelVersion || 'baseline'}
                    </span>
                  </div>
                </div>
              )}

              {/* Human Review Summary */}
              {report.review && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1 text-xs">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Reviewer Assessment ({report.review.reviewedBy || 'Reviewer'})
                  </div>
                  {report.review.reason && (
                    <p className="text-emerald-900">
                      <strong>Reason:</strong> {report.review.reason}
                    </p>
                  )}
                  {report.review.notes && (
                    <p className="text-emerald-800">
                      <strong>Notes:</strong> {report.review.notes}
                    </p>
                  )}
                </div>
              )}

              {/* Related Signals */}
              {(relatedReports.length > 0 || relatedSocial.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
                      Possible Related Reports ({relatedReports.length})
                    </h4>
                    <div className="space-y-1.5">
                      {relatedReports.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => onSelectRelatedReport?.(rel.publicId)}
                          className="w-full text-left p-2.5 bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 rounded-lg text-xs transition"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-sky-700">{rel.publicId}</span>
                            <span className="text-[10px] uppercase text-slate-500">{rel.status}</span>
                          </div>
                          <div className="font-medium text-slate-800 line-clamp-1 mt-0.5">{rel.title}</div>
                        </button>
                      ))}
                      {relatedReports.length === 0 && (
                        <p className="text-xs text-slate-400 italic">None linked yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Correlated Social Signals ({relatedSocial.length})
                    </h4>
                    <div className="space-y-1.5">
                      {relatedSocial.slice(0, 3).map((soc) => (
                        <div key={soc.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                          <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                            <span className="capitalize font-semibold text-sky-700">{soc.platform}</span>
                            <span>{soc.sourceMode}</span>
                          </div>
                          <p className="text-slate-700 text-[11px] line-clamp-2 italic">"{soc.text}"</p>
                        </div>
                      ))}
                      {relatedSocial.length === 0 && (
                        <p className="text-xs text-slate-400 italic">No matching social signals.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Audit Timeline */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">
                  Immutable Audit Timeline ({auditEvents.length})
                </h4>
                <AuditTimeline
                  events={auditEvents}
                  emptyText="No status transitions or evidence events recorded yet."
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
