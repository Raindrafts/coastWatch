import React from 'react';
import { AuditEvent } from '@coastwatch/contracts';
import {
  History,
  Link2,
  Unlink,
  ShieldCheck,
  PlusCircle,
  Camera,
  Megaphone,
  MessageSquare
} from 'lucide-react';

interface AuditTimelineProps {
  events: AuditEvent[];
  loading?: boolean;
  emptyText?: string;
}

function getActionVisual(event: AuditEvent) {
  const isBroadcast = event.action === 'STATUS_CHANGE' && event.metadata?.channel;
  if (isBroadcast) {
    return {
      label: 'BROADCAST DISPATCHED',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      dotClass: 'bg-rose-500 text-white',
      icon: <Megaphone className="w-3 h-3" />
    };
  }

  switch (event.action) {
    case 'REPORT_CREATED':
      return {
        label: 'REPORT FILED',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
        dotClass: 'bg-sky-600 text-white',
        icon: <PlusCircle className="w-3 h-3" />
      };
    case 'EVIDENCE_ADDED':
      return {
        label: 'EVIDENCE ATTACHED',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        dotClass: 'bg-indigo-600 text-white',
        icon: <Camera className="w-3 h-3" />
      };
    case 'LINK_REPORT':
      return {
        label: 'REPORT LINKED',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        dotClass: 'bg-emerald-600 text-white',
        icon: <Link2 className="w-3 h-3" />
      };
    case 'UNLINK_REPORT':
      return {
        label: 'REPORT UNLINKED',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        dotClass: 'bg-amber-600 text-white',
        icon: <Unlink className="w-3 h-3" />
      };
    case 'LINK_SOCIAL_POST':
      return {
        label: 'SOCIAL SIGNAL LINKED',
        badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200',
        dotClass: 'bg-cyan-600 text-white',
        icon: <MessageSquare className="w-3 h-3" />
      };
    case 'STATUS_CHANGE':
    default:
      return {
        label: event.action.replace(/_/g, ' '),
        badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
        dotClass: 'bg-slate-700 text-white',
        icon: <ShieldCheck className="w-3 h-3" />
      };
  }
}

export const AuditTimeline: React.FC<AuditTimelineProps> = ({
  events,
  loading = false,
  emptyText = 'No audit records logged yet.'
}) => {
  if (loading) {
    return (
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 animate-pulse">
        Loading audit timeline...
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-lg text-xs text-slate-400 italic flex items-center gap-2">
        <History className="w-3.5 h-3.5" />
        <span>{emptyText}</span>
      </div>
    );
  }

  return (
    <ol className="relative border-l-2 border-slate-200 ml-2.5 space-y-3 py-1">
      {events.map((aud) => {
        const visual = getActionVisual(aud);
        const prevStatus = aud.metadata?.previousStatus as string | undefined;
        const nextStatus =
          (aud.metadata?.newStatus as string | undefined) ||
          (aud.metadata?.newReviewStatus as string | undefined);
        const linkedId =
          (aud.metadata?.reportPublicId as string | undefined) ||
          (aud.metadata?.linkedSocialPostId as string | undefined);

        return (
          <li key={aud.id} className="ml-5 relative">
            <span
              className={`absolute -left-[29px] top-1 flex items-center justify-center w-5 h-5 rounded-full ring-4 ring-white shadow-sm ${visual.dotClass}`}
            >
              {visual.icon}
            </span>

            <div className="p-2.5 bg-slate-50/90 hover:bg-white rounded-lg border border-slate-200 transition text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${visual.badgeClass}`}
                  >
                    {visual.label}
                  </span>
                  {prevStatus && nextStatus && (
                    <span className="text-[10px] font-mono text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {prevStatus} → {nextStatus}
                    </span>
                  )}
                  {!prevStatus && nextStatus && (
                    <span className="text-[10px] font-mono text-slate-600 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      status: {nextStatus}
                    </span>
                  )}
                  {linkedId && (
                    <span className="text-[10px] font-mono text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-200">
                      {linkedId}
                    </span>
                  )}
                </div>

                <div className="text-[10px] text-slate-400 font-mono">
                  {new Date(aud.timestamp).toLocaleString()}
                </div>
              </div>

              {aud.reason && <p className="text-slate-700 text-[11px] leading-snug">{aud.reason}</p>}
              {aud.notes && (
                <p className="text-slate-500 text-[11px] italic bg-white/80 px-2 py-1 rounded border border-slate-100">
                  Note: {aud.notes}
                </p>
              )}

              <div className="text-[10px] text-slate-400 flex items-center gap-2 pt-0.5">
                <span>
                  Actor: <strong className="text-slate-600 capitalize">{aud.actorRole}</strong> ({aud.actorId})
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
};
