'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { StatusBadge } from '../../components/StatusBadge';

interface Task {
  id?: string;
  title?: string;
  description?: string;
  status?: string;
  [key: string]: unknown;
}

interface Epic {
  id?: string;
  title?: string;
  description?: string;
  status?: string;
  tasks?: Task[];
  [key: string]: unknown;
}

interface Project {
  id: string;
  name: string;
  status: string;
  repoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
  epics?: Epic[];
  queue?: Record<string, unknown>;
  [key: string]: unknown;
}

interface DeploymentCheck {
  [key: string]: unknown;
}

const TABS = ['Overview', 'Epics', 'Deployment'] as const;
type Tab = typeof TABS[number];

const IMPLEMENT_ALLOWED = ['created', 'planning'];

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [deployment, setDeployment] = useState<DeploymentCheck | null>(null);
  const [tab, setTab] = useState<Tab>('Overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [confirmImplement, setConfirmImplement] = useState(false);

  const fetchProject = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${id}`);
      if (!res.ok) throw new Error('Not found');
      setProject(await res.json());
    } catch (e) {
      setError(String(e));
    }
    setLoading(false);
  }, [id]);

  const fetchDeployment = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${id}/deployment-check`);
      if (res.ok) setDeployment(await res.json());
    } catch {}
  }, [id]);

  useEffect(() => {
    fetchProject();
    const interval = setInterval(fetchProject, 10000);
    return () => clearInterval(interval);
  }, [fetchProject]);

  useEffect(() => {
    if (tab === 'Deployment') fetchDeployment();
  }, [tab, fetchDeployment]);

  async function handleImplement() {
    setActionLoading('implement');
    setConfirmImplement(false);
    try {
      const res = await fetch(`/api/projects/${id}/implement`, { method: 'POST' });
      if (!res.ok) throw new Error(await res.text());
      await fetchProject();
    } catch (e) {
      alert(`Error: ${e}`);
    }
    setActionLoading('');
  }

  async function handleArchive() {
    if (!confirm('Archive this project?')) return;
    setActionLoading('archive');
    try {
      const res = await fetch(`/api/projects/${id}/archive`, { method: 'POST' });
      if (!res.ok) throw new Error(await res.text());
      await fetchProject();
    } catch (e) {
      alert(`Error: ${e}`);
    }
    setActionLoading('');
  }

  async function handleDelete() {
    if (!confirm('Delete this project permanently? This cannot be undone.')) return;
    setActionLoading('delete');
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      router.push('/');
    } catch (e) {
      alert(`Error: ${e}`);
      setActionLoading('');
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-500">Loading…</div>
  );

  if (error || !project) return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
      <p className="text-red-400">{error || 'Project not found'}</p>
      <Link href="/" className="text-blue-400 hover:text-blue-300">← Back to dashboard</Link>
    </div>
  );

  const epics: Epic[] = project.epics || [];
  const canImplement = epics.length > 0 && IMPLEMENT_ALLOWED.includes(project.status?.toLowerCase());

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <Link href="/" className="text-slate-400 hover:text-white transition-colors text-sm">← Back</Link>
          <div className="h-5 w-px bg-slate-700" />
          <h1 className="font-bold text-white text-xl truncate">{project.name}</h1>
          <StatusBadge status={project.status} />
          <div className="ml-auto flex gap-2">
            <Link
              href={`/projects/${id}/plan`}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Edit Plan
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-800 mb-8">
          {TABS.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                tab === t
                  ? 'text-white bg-slate-800 border-b-2 border-blue-500'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
              {t === 'Epics' && epics.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-slate-700 text-xs rounded-full">{epics.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {tab === 'Overview' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">Project Info</h3>
              <dl className="space-y-3">
                <div className="flex gap-4">
                  <dt className="text-slate-400 w-28 shrink-0">Status</dt>
                  <dd><StatusBadge status={project.status} /></dd>
                </div>
                {project.repoUrl && (
                  <div className="flex gap-4">
                    <dt className="text-slate-400 w-28 shrink-0">Repository</dt>
                    <dd><a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 break-all">{project.repoUrl}</a></dd>
                  </div>
                )}
                {project.createdAt && (
                  <div className="flex gap-4">
                    <dt className="text-slate-400 w-28 shrink-0">Created</dt>
                    <dd className="text-slate-200">{new Date(project.createdAt).toLocaleString()}</dd>
                  </div>
                )}
                {project.updatedAt && (
                  <div className="flex gap-4">
                    <dt className="text-slate-400 w-28 shrink-0">Updated</dt>
                    <dd className="text-slate-200">{new Date(project.updatedAt).toLocaleString()}</dd>
                  </div>
                )}
              </dl>
            </div>
            {project.queue && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-3">Queue Stats</h3>
                <pre className="text-xs text-slate-300 overflow-auto">{JSON.stringify(project.queue, null, 2)}</pre>
              </div>
            )}
          </div>
        )}

        {/* Epics tab */}
        {tab === 'Epics' && (
          <div className="space-y-4">
            {epics.length === 0 ? (
              <div className="flex flex-col items-center py-16 gap-4">
                <p className="text-slate-500">No epics yet. Generate a plan first.</p>
                <Link href={`/projects/${id}/plan`} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-sm">
                  Write Specification
                </Link>
              </div>
            ) : (
              <>
                {canImplement && (
                  <div className="flex justify-end mb-2">
                    {confirmImplement ? (
                      <div className="flex items-center gap-3 bg-yellow-950/50 border border-yellow-700 rounded-xl px-4 py-3">
                        <span className="text-yellow-200 text-sm">Start implementation? This will begin coding.</span>
                        <button onClick={handleImplement} disabled={actionLoading === 'implement'} className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-500 text-white text-sm rounded-lg disabled:opacity-50">
                          {actionLoading === 'implement' ? 'Starting…' : 'Confirm'}
                        </button>
                        <button onClick={() => setConfirmImplement(false)} className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm rounded-lg">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmImplement(true)}
                        className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white font-semibold rounded-lg transition-colors text-sm"
                      >
                        🚀 Start Implementation
                      </button>
                    )}
                  </div>
                )}
                {epics.map((epic, ei) => (
                  <div key={epic.id || ei} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-bold text-slate-500 uppercase">Epic {ei + 1}</span>
                      <h4 className="font-semibold text-white">{epic.title || 'Untitled Epic'}</h4>
                      {epic.status && <StatusBadge status={epic.status} />}
                    </div>
                    {epic.description && <p className="text-slate-400 text-sm mb-3">{epic.description}</p>}
                    {epic.tasks && epic.tasks.length > 0 && (
                      <ul className="space-y-2 pl-4 border-l border-slate-700">
                        {epic.tasks.map((task, ti) => (
                          <li key={task.id || ti} className="flex items-start gap-2">
                            <span className="text-slate-500 text-xs mt-1">▸</span>
                            <div>
                              <span className="text-slate-200 text-sm">{task.title || task.description || JSON.stringify(task)}</span>
                              {task.status && <span className="ml-2"><StatusBadge status={task.status} /></span>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Deployment tab */}
        {tab === 'Deployment' && (
          <div className="space-y-4">
            {!deployment ? (
              <div className="flex items-center justify-center py-16 text-slate-500">Loading deployment info…</div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-4">Deployment Check</h3>
                <pre className="text-sm text-slate-300 overflow-auto whitespace-pre-wrap">{JSON.stringify(deployment, null, 2)}</pre>
              </div>
            )}
          </div>
        )}

        {/* Danger zone */}
        <div className="mt-12 border border-red-900/50 rounded-xl p-5 bg-red-950/10">
          <h3 className="text-sm font-semibold text-red-400 uppercase tracking-wide mb-4">Danger Zone</h3>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleArchive}
              disabled={!!actionLoading || project.status === 'archived'}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-slate-200 text-sm rounded-lg transition-colors"
            >
              {actionLoading === 'archive' ? 'Archiving…' : 'Archive Project'}
            </button>
            <button
              onClick={handleDelete}
              disabled={!!actionLoading}
              className="px-4 py-2 bg-red-900 hover:bg-red-800 disabled:opacity-50 text-red-100 text-sm font-semibold rounded-lg transition-colors"
            >
              {actionLoading === 'delete' ? 'Deleting…' : 'Delete Project'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
