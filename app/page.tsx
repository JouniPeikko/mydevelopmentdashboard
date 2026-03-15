'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { StatusBadge } from './components/StatusBadge';

interface Project {
  id: string;
  name: string;
  status: string;
  repoUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface Metrics {
  totalProjects?: number;
  activeProjects?: number;
  completedProjects?: number;
  queueLength?: number;
  [key: string]: unknown;
}

function NewProjectModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), ...(repoUrl ? { repoUrl } : {}) }),
      });
      if (!res.ok) throw new Error(await res.text());
      onCreated();
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold text-white mb-4">New Project</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Project Name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="my-awesome-project"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Repository URL (optional)</label>
            <input
              type="url"
              value={repoUrl}
              onChange={e => setRepoUrl(e.target.value)}
              placeholder="https://github.com/user/repo"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading || !name.trim()} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors">
              {loading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [metrics, setMetrics] = useState<Metrics>({});
  const [healthy, setHealthy] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [pRes, mRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/metrics'),
      ]);
      if (pRes.ok) setProjects(await pRes.json());
      if (mRes.ok) setMetrics(await mRes.json());
    } catch {}
    setLoading(false);
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      setHealthy(res.ok);
    } catch {
      setHealthy(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    checkHealth();
    const dataInterval = setInterval(fetchAll, 10000);
    const healthInterval = setInterval(checkHealth, 10000);
    return () => { clearInterval(dataInterval); clearInterval(healthInterval); };
  }, [fetchAll, checkHealth]);

  const running = projects.filter(p => !['completed', 'archived', 'created'].includes(p.status)).length;
  const completed = projects.filter(p => p.status === 'completed').length;

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-white tracking-tight">Agent Dashboard</span>
            <div className="flex items-center gap-1.5 ml-2">
              <div className={`w-2.5 h-2.5 rounded-full ${healthy === null ? 'bg-slate-500' : healthy ? 'bg-green-400 shadow-[0_0_8px_#4ade80]' : 'bg-red-500 shadow-[0_0_8px_#f87171]'}`} />
              <span className="text-xs text-slate-400">{healthy === null ? 'checking…' : healthy ? 'online' : 'offline'}</span>
            </div>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg transition-colors text-sm"
          >
            <span className="text-lg leading-none">+</span>
            New Project
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Metrics bar */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total Projects', value: projects.length },
            { label: 'Running', value: running },
            { label: 'Completed', value: completed },
          ].map(m => (
            <div key={m.label} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="text-3xl font-bold text-white">{m.value}</div>
              <div className="text-sm text-slate-400 mt-1">{m.label}</div>
            </div>
          ))}
        </div>

        {/* Projects grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">Loading projects…</div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="text-slate-500 text-lg">No projects yet</div>
            <button onClick={() => setShowModal(true)} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg transition-colors">
              Create your first project
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map(project => (
              <div key={project.id} className="bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-xl p-5 transition-colors group">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <h3 className="font-semibold text-white text-lg leading-tight break-all">{project.name}</h3>
                  <StatusBadge status={project.status} />
                </div>
                {project.repoUrl && (
                  <p className="text-xs text-slate-400 mb-2 truncate">
                    <span className="text-slate-500">repo: </span>{project.repoUrl}
                  </p>
                )}
                {project.createdAt && (
                  <p className="text-xs text-slate-500 mb-4">
                    Created {new Date(project.createdAt).toLocaleDateString()}
                  </p>
                )}
                <div className="flex gap-2 mt-auto">
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex-1 text-center px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-lg transition-colors"
                  >
                    View
                  </Link>
                  <Link
                    href={`/projects/${project.id}/plan`}
                    className="flex-1 text-center px-3 py-1.5 bg-blue-900/50 hover:bg-blue-900 text-blue-300 text-sm rounded-lg transition-colors"
                  >
                    Plan
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showModal && (
        <NewProjectModal onClose={() => setShowModal(false)} onCreated={fetchAll} />
      )}
    </div>
  );
}
