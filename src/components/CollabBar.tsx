"use client";
import type { Collab } from "@/lib/useCollab";
export function CollabBar({ collab }: { collab: Collab }) {
  return (<>
    <span aria-live="polite" className="text-sm text-slate-500">{collab.msg}</span>
    {collab.doc && collab.orgs.length > 0 && <select aria-label="Share with team" defaultValue="" onChange={(e) => collab.shareWith(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Not shared</option>{collab.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>}
  </>);
}
export function CollabAlerts({ collab }: { collab: Collab }) {
  return (<>
    {collab.stale && <div role="alert" className="flex items-center justify-between rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Someone else updated this diagram. <button onClick={collab.reload} className="font-medium underline">Reload</button></div>}
    {collab.doc?.canEdit === false && <p className="text-sm text-slate-500">You have view-only access to this diagram.</p>}
  </>);
}
