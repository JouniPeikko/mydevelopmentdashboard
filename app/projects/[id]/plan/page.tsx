'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { StatusBadge } from '../../../components/StatusBadge';

interface Epic {
  id?: string;
  title?: string;
  description?: string;
  tasks?: { title?: string; description?: string }[];
  [key: string]: unknown;
}

interface Project {
  id: string;
  name: string;
  status: string;
}

export default function PlanPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [spec, setSpec] = useState('');
  const [epics, setEpics] = useState<Epic[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/projects/${id}`)
      .then(r => r.json())
      .then(setProject)
      .catch(() => {});
  }, [id]);

  async function handleGenerate() {
    if (!spec.trim()) return;
    setLoading(true);
    setError('');
    setEpics(null);
    try {
      const res = await fetch(`/api/projects/${id}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ specification: spec }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || JSON.stringify(data));
      // Extract epics from response (could be nested)
      const epicList = data.epics || data.plan?.epics || (Array.isArray(data) ? data : null);
      setEpics(epicList);
    } catch (e) {
      setError(String(e));
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-900/50 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <Link href={`/projects/${id}`} className="text-slate-400 hover:text-white transition-colors text-sm">← Back</Link>
          <div className="h-5 w-px bg-slate-700" />
          <span className="text-white font-semibold">{project?.name || 'Project'}</span>
          {project?.status && <StatusBadge status={project.status} />}
          <span className="text-slate-400 text-sm">/ Plan</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Spec input */}
          <div>
            <h2 className="text-lg font-bold text-white mb-3">Project Specification</h2>
            <p className="text-slate-400 text-sm mb-4">Write your project specification in Markdown. Be detailed about features, requirements, and constraints.</p>
            <textarea
              value={spec}
              onChange={e => setSpec(e.target.value)}
              placeholder="# My Project&#10;&#10;## Overview&#10;Build a...&#10;&#10;## Features&#10;- Feature 1&#10;- Feature 2&#10;&#10;## Technical Requirements&#10;..."
              className="w-full h-80 px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-mono text-sm placeholder-slate-600 focus:outline-none focus:border-blue-500 resize-y"
            />
            {error && <p className="mt-2 text-red-400 text-sm">{error}</p>}
            <div className="flex gap-3 mt-4">
              <button
                onClick={handleGenerate}
                disabled={loading || !spec.trim()}
                className="flex-1 px-5 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Generating Epics…
                  </span>
                ) : '⚡ Generate Epics'}
              </button>
            </div>
          </div>

          {/* Epics preview */}
          <div>
            <h2 className="text-lg font-bold text-white mb-3">Epics Preview</h2>
            {!epics && !loading && (
              <div className="flex items-center justify-center h-80 bg-slate-900 border border-dashed border-slate-700 rounded-xl text-slate-500 text-sm">
                Epics will appear here after generation
              </div>
            )}
            {loading && (
              <div className="flex items-center justify-center h-80 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-sm">
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Planning with AI…
                </span>
              </div>
            )}
            {epics && !loading && (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {epics.length === 0 ? (
                  <div className="text-slate-400 text-sm p-4 bg-slate-900 rounded-xl border border-slate-800">No epics returned. Check the API response.</div>
                ) : (
                  epics.map((epic, i) => (
                    <div key={epic.id || i} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs text-slate-500 font-bold uppercase">Epic {i + 1}</span>
                        <span className="font-semibold text-white text-sm">{epic.title || 'Untitled'}</span>
                      </div>
                      {epic.description && <p className="text-slate-400 text-xs mb-2">{epic.description}</p>}
                      {epic.tasks && epic.tasks.length > 0 && (
                        <ul className="space-y-1 pl-3 border-l border-slate-700">
                          {epic.tasks.map((t, ti) => (
                            <li key={ti} className="text-slate-300 text-xs">▸ {t.title || t.description}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))
                )}
                <div className="pt-2">
                  <Link
                    href={`/projects/${id}`}
                    className="block w-full text-center px-4 py-2.5 bg-green-700 hover:bg-green-600 text-white font-semibold rounded-xl transition-colors text-sm"
                  >
                    ✓ Done — Back to Project
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
