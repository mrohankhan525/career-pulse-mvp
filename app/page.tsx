'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  Send,
  Bot,
  User,
  Sparkles,
  Search,
  MapPin,
  DollarSign,
  CheckCircle2,
  Clock,
  XCircle,
  Trophy,
  Loader2,
  UserCircle2,
  RotateCcw,
  Save,
  TrendingUp,
  Layers,
  AlertCircle,
} from 'lucide-react';

interface JobApplication {
  id: string;
  company: string;
  role: string;
  status: 'Applied' | 'Interview' | 'Offer' | 'Rejected';
  salary?: string;
  location?: string;
  notes?: string;
  created_at: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function CareerPulseDashboard() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [skills, setSkills] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState(false);

  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<'Applied' | 'Interview' | 'Offer' | 'Rejected'>('Applied');
  const [salary, setSalary] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      
              content:
        'Welcome to CareerPulse AI Coach. I analyze your saved profile, skills, and tracked job applications in real time to help with tailored interview questions, skill-gap feedback, and cover letters. Select a quick prompt below or ask a question to get started.',

    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

   useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch('/api/applications');
        const data = await res.json();
        if (data.applications) setApplications(data.applications);
        if (data.profile && data.profile.full_name) {
          setFullName(data.profile.full_name || '');
          setTargetRole(data.profile.target_role || '');
          setSkills(data.profile.skills || '');
          setBio(data.profile.bio || '');
        }
      } catch (err) {
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(false);
    setDbError(null);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'profile',
          full_name: fullName,
          target_role: targetRole,
          skills,
          bio,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setProfileSavedMsg(true);
        setTimeout(() => setProfileSavedMsg(false), 3500);
      } else {
        setDbError(data.error || 'Profile save nahi ho saki.');
      }
    } catch {
      setDbError('Network error while saving profile.');
    } finally {
      setSavingProfile(false);
    }
  };


  const handleAddApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    setSubmitting(true);
    setDbError(null);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company, role, status, salary, location, notes }),
      });
      const data = await res.json();
      if (res.ok) {
        setApplications([data, ...applications]);
        setCompany('');
        setRole('');
        setStatus('Applied');
        setSalary('');
        setLocation('');
        setNotes('');
      } else {
        setDbError(data.error || 'Application save nahi ho saki.');
      }
    } catch {
      setDbError('Network error while saving application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: JobApplication['status']) => {
    const prev = [...applications];
    setApplications(applications.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
    try {
      const res = await fetch('/api/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (!res.ok) setApplications(prev);
    } catch {
      setApplications(prev);
    }
  };

  const handleDelete = async (id: string) => {
    const prev = [...applications];
    setApplications(applications.filter((a) => a.id !== id));
    try {
      const res = await fetch(`/api/applications?id=${id}`, { method: 'DELETE' });
      if (!res.ok) setApplications(prev);
    } catch {
      setApplications(prev);
    }
  };

  const sendPrompt = async (textToSend: string) => {
    if (!textToSend.trim() || chatLoading) return;
    const userMsg: ChatMessage = { role: 'user', content: textToSend };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend, history: updated }),
      });
      const data = await res.json();
      if (res.ok && data.reply) {
        setMessages([...updated, { role: 'assistant', content: data.reply }]);
      } else {
        setMessages([
          ...updated,
          { role: 'assistant', content: `Error: ${data.error || 'AI response failed.'}` },
        ]);
      }
    } catch {
      setMessages([...updated, { role: 'assistant', content: 'Connection error. Try again.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(chatInput);
  };

  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.role.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: applications.length,
    interviews: applications.filter((a) => a.status === 'Interview').length,
    offers: applications.filter((a) => a.status === 'Offer').length,
    rejected: applications.filter((a) => a.status === 'Rejected').length,
  };

  const successRate =
    stats.total > 0 ? Math.round(((stats.interviews + stats.offers) / stats.total) * 100) : 0;

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'Interview':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]';
      case 'Offer':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]';
      case 'Rejected':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      default:
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    }
  };
  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 relative overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[130px]" />
        <div className="absolute top-1/3 -right-40 w-[450px] h-[450px] rounded-full bg-fuchsia-600/15 blur-[130px]" />
        <div className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[130px]" />
      </div>

      <header className="bg-[#090d1c]/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
                        <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-indigo-500 to-fuchsia-500 rounded-2xl blur opacity-70 group-hover:opacity-100 transition duration-300" />
              <div className="relative w-11 h-11 bg-[#0a0f22] rounded-2xl border border-white/20 flex items-center justify-center shadow-inner">
                <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
                  <defs>
                    <linearGradient id="cpGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#38bdf8" />
                      <stop offset="0.5" stopColor="#818cf8" />
                      <stop offset="1" stopColor="#e879f9" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M18 3L31 10.5V25.5L18 33L5 25.5V10.5L18 3Z"
                    stroke="url(#cpGrad)"
                    strokeWidth="2"
                    fill="rgba(99, 102, 241, 0.12)"
                  />
                  <path
                    d="M9 20H13.5L16 13L20 23L22.5 17H27"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="27" cy="17" r="2.2" fill="#38bdf8" />
                </svg>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold text-white">CareerPulse AI</h1>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  MVP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                AI-Powered Career & Application Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {fullName && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 text-slate-200 border border-white/10">
                <UserCircle2 className="w-3.5 h-3.5 text-cyan-400" /> {fullName}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-200 border border-indigo-400/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              OpenRouter + Supabase
            </span>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {dbError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Database Error: {dbError}</span>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white/[0.03] backdrop-blur-md p-5 rounded-2xl border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Total Applied</span>
              <Clock className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-3xl font-extrabold mt-2 text-white">{stats.total}</p>
          </div>
          <div className="bg-white/[0.03] backdrop-blur-md p-5 rounded-2xl border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Interviews</span>
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-3xl font-extrabold mt-2 text-amber-400">{stats.interviews}</p>
          </div>
          <div className="bg-white/[0.03] backdrop-blur-md p-5 rounded-2xl border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Offers</span>
              <Trophy className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-3xl font-extrabold mt-2 text-emerald-400">{stats.offers}</p>
          </div>
          <div className="bg-white/[0.03] backdrop-blur-md p-5 rounded-2xl border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Rejected</span>
              <XCircle className="w-4 h-4 text-rose-400" />
            </div>
            <p className="text-3xl font-extrabold mt-2 text-rose-400">{stats.rejected}</p>
          </div>
          <div className="col-span-2 lg:col-span-1 bg-gradient-to-br from-indigo-600/20 to-fuchsia-600/20 p-5 rounded-2xl border border-indigo-400/30">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-indigo-200 uppercase">Interview Rate</span>
              <TrendingUp className="w-4 h-4 text-fuchsia-400" />
            </div>
            <p className="text-3xl font-extrabold mt-2 text-white">{successRate}%</p>
            <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 rounded-full"
                style={{ width: `${successRate}%` }}
              />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white/[0.03] backdrop-blur-md p-6 rounded-2xl border border-white/10 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-white">
                  <UserCircle2 className="w-4 h-4 text-fuchsia-400" /> My Profile (AI Memory)
                </h2>
                {profileSavedMsg && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                    Saved to Supabase
                  </span>
                )}
              </div>
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Your Full Name (e.g. Mohammad Rohan)"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                  />
                  <input
                    type="text"
                    placeholder="Target Role (e.g. Full-Stack & AI Developer)"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Your Skills (e.g. Next.js, React, TypeScript, Supabase, SQL)"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                />
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="Short Bio (e.g. CS student in Karachi building AI web apps)"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                  />
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-bold uppercase rounded-xl transition shrink-0"
                  >
                    {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Profile
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white/[0.03] backdrop-blur-md p-6 rounded-2xl border border-white/10 shadow-xl">
              <h2 className="text-sm font-bold uppercase tracking-wider mb-4 flex items-center gap-2 text-white">
                <Layers className="w-4 h-4 text-cyan-400" /> Track New Job / Internship
              </h2>
              <form onSubmit={handleAddApplication} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Company Name * (e.g. Systems Limited)"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Job Role * (e.g. Frontend Developer Intern)"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as JobApplication['status'])}
                    className="w-full px-3 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="Applied">Applied</option>
                    <option value="Interview">Interview</option>
                    <option value="Offer">Offer</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Location (e.g. Karachi)"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <input
                    type="text"
                    placeholder="Salary (Optional)"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Job Description / Required Skills / Interview Notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#060913]/80 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold uppercase rounded-xl transition disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Save Application
                </button>
              </form>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search company or role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/[0.03] border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 text-sm bg-[#090d1c] border border-white/10 rounded-xl text-white focus:outline-none focus:border-indigo-400"
              >
                <option value="All">All Statuses</option>
                <option value="Applied">Applied</option>
                <option value="Interview">Interview</option>
                <option value="Offer">Offer</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="space-y-3">
              {loading ? (
                <div className="bg-white/[0.03] p-10 rounded-2xl border border-white/10 text-center text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-cyan-400 mx-auto mb-2" />
                  <p className="text-sm">Syncing with Supabase...</p>
                </div>
              ) : filteredApps.length === 0 ? (
                <div className="bg-white/[0.03] p-10 rounded-2xl border border-white/10 text-center text-slate-400">
                  <p className="text-sm">No applications yet. Add one above to get started!</p>
                </div>
              ) : (
                filteredApps.map((app) => (
                  <div
                    key={app.id}
                    className="bg-white/[0.03] backdrop-blur-md p-5 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-bold text-base text-white">{app.role}</h3>
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(app.status)}`}>
                          {app.status}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-cyan-400">{app.company}</p>
                      <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                        {app.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" /> {app.location}
                          </span>
                        )}
                        {app.salary && (
                          <span className="inline-flex items-center gap-1">
                            <DollarSign className="w-3.5 h-3.5" /> {app.salary}
                          </span>
                        )}
                      </div>
                      {app.notes && (
                        <p className="text-xs text-slate-300 bg-[#060913]/80 p-2.5 rounded-xl border border-white/5 mt-2">
                          {app.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value as JobApplication['status'])}
                        className="text-xs px-2.5 py-1.5 border border-white/10 rounded-xl bg-[#060913] text-slate-200 font-medium"
                      >
                        <option value="Applied">Applied</option>
                        <option value="Interview">Interview</option>
                        <option value="Offer">Offer</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                      <button
                        onClick={() => handleDelete(app.id)}
                        className="p-2 text-slate-400 hover:text-rose-400 rounded-xl transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="lg:col-span-5">
                        <div className="bg-[#080d1d]/95 backdrop-blur-2xl rounded-3xl border border-indigo-400/25 ring-1 ring-white/10 shadow-[0_20px_70px_-15px_rgba(79,70,229,0.45)] flex flex-col h-[680px] sticky top-24 overflow-hidden">
              <div className="p-4 bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-cyan-200" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm">CareerPulse AI Coach</h2>
                    <p className="text-[11px] text-indigo-100">Context-Aware • OpenRouter Powered</p>
                  </div>
                </div>
                <button
                                    onClick={() => setMessages([{ role: 'assistant', content: 'Conversation reset. Ask about your tracked applications, interview preparation, or cover letters anytime.' }])}
                  className="p-2 hover:bg-white/20 rounded-xl transition"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#060913]/60">
                {messages.map((msg, index) => (
                  <div key={index} className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}
                    <div
                                            className={`max-w-[85%] rounded-2xl px-4 py-3 text-[13px] leading-6 whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-600 text-white rounded-br-sm shadow-lg shadow-indigo-500/25'
                          : 'bg-[#111830] border border-indigo-300/15 text-slate-100 rounded-bl-sm shadow-md'
                      }`}

                       
                    >
                                            {msg.content.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
                        part.startsWith('**') && part.endsWith('**') ? (
                          <strong key={i} className="font-semibold text-white">
                            {part.slice(2, -2)}
                          </strong>
                        ) : (
                          part
                        )
                      )}

                    </div>
                    {msg.role === 'user' && (
                      <div className="w-7 h-7 rounded-xl bg-white/10 text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                ))}
                                {chatLoading && (
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="rounded-2xl rounded-bl-sm bg-[#111830] border border-indigo-300/15 px-4 py-3 flex items-center gap-2.5">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-400 animate-bounce [animation-delay:300ms]" />
                      </span>
                      <span className="text-xs text-slate-300">Reviewing profile &amp; tracked roles...</span>
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              <div className="px-3 py-2.5 border-t border-white/10 bg-[#090d1c] flex gap-1.5 overflow-x-auto">
                <button
                  type="button"
                                    onClick={() => sendPrompt('Summarize my profile, live application metrics, and skill alignment.')}

                  className="text-[11px] font-medium whitespace-nowrap px-3 py-1.5 rounded-xl bg-white/5 hover:bg-indigo-500/20 text-slate-300 border border-white/10"
                >
                  Who am I?
                </button>
                <button
                  type="button"
                                    onClick={() => sendPrompt('Give me 5 tailored technical interview questions for my tracked roles.')}

                  className="text-[11px] font-medium whitespace-nowrap px-3 py-1.5 rounded-xl bg-white/5 hover:bg-indigo-500/20 text-slate-300 border border-white/10"
                >
                  Interview Prep
                </button>
                <button
                  type="button"
                  onClick={() => sendPrompt('Write a tailored cover letter for my tracked role')}
                  className="text-[11px] font-medium whitespace-nowrap px-3 py-1.5 rounded-xl bg-white/5 hover:bg-indigo-500/20 text-slate-300 border border-white/10"
                >
                  Cover Letter
                </button>
              </div>

              <form onSubmit={handleSendMessage} className="p-3 border-t border-white/10 bg-[#090d1c] flex gap-2">
                <input
                  type="text"
                  placeholder="Ask AI Coach in English or Roman Urdu..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 text-xs bg-[#060913] border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="p-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white rounded-xl disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
