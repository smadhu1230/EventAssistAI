import { useEffect, useState, type FormEvent } from 'react';
import { Bot, LogOut, RefreshCw, Send } from 'lucide-react';
import { api } from '../api/apiService';
import type { Account, ParticipantQuery } from '../types';

export function ParticipantPortal({ account, onLogout }: { account: Account; onLogout: () => Promise<void> }) {
  const [view, setView] = useState<'submit' | 'queries'>('submit');
  const [eventName, setEventName] = useState('');
  const [registrationId, setRegistrationId] = useState('');
  const [description, setDescription] = useState('');
  const [queries, setQueries] = useState<ParticipantQuery[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  async function refresh() {
    setLoading(true); setError('');
    try { setQueries((await api.myQueries()).queries); }
    catch (err) { setQueries([]); setError(err instanceof Error ? err.message : 'Unable to load your queries.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { if(view === 'queries') void refresh(); }, [view]);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setSuccess('');
    try {
      const result = await api.submitOwn({eventName,registrationId,description});
      setSuccess(result.responseSource === 'Automatic FAQ'
        ? 'Query #' + result.id + ' submitted. An approved FAQ answer is available in My Queries.'
        : 'Query #' + result.id + ' submitted successfully. Check My Queries for your status and organizer reply.');
      setEventName('');setRegistrationId('');setDescription('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to submit query.'); }
    finally { setBusy(false); }
  }
  const field='w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-400';
  const nav=(target: 'submit' | 'queries')=>{setView(target);setError('');};
  return <div className="min-h-screen bg-slate-50">
    <header className="bg-[#0B1F3A] text-white">
      <div className="mx-auto max-w-5xl flex flex-wrap items-center gap-4 px-5 py-5">
        <Bot className="text-blue-400 h-8 w-8"/><div><h1 className="font-bold text-xl">EventAssist AI</h1><p className="text-xs text-slate-300">Participant portal</p></div>
        <button onClick={()=>void onLogout()} className="ml-auto rounded-lg border border-white/30 px-3 py-2 text-sm"><LogOut className="inline w-4 h-4 mr-1"/> Sign out</button>
      </div>
    </header>
    <main className="mx-auto max-w-5xl px-5 py-8 space-y-6">
      <div><h2 className="text-2xl font-bold">Welcome, {account.name}</h2><p className="text-sm text-slate-500">Submit an event query or follow its progress.</p></div>
      <nav className="flex gap-2">
        {(['submit','queries'] as const).map(t=><button key={t} onClick={()=>nav(t)} className={'rounded-lg px-5 py-2.5 font-medium '+(view===t?'bg-blue-600 text-white':'bg-white border border-slate-200 text-slate-700')}>{t==='submit'?'Submit Query':'My Queries'}</button>)}
      </nav>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      {view==='submit' ? <form onSubmit={submit} className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="font-semibold text-lg">New query</h3>
        <p className="text-sm text-slate-600 break-all">Submitting as {account.name} · {account.email}</p>
        <label className="block text-sm font-medium">Event name *<input className={field} value={eventName} onChange={e=>setEventName(e.target.value)} required maxLength={150}/></label>
        <label className="block text-sm font-medium">Registration ID (optional)<input className={field} value={registrationId} onChange={e=>setRegistrationId(e.target.value)} maxLength={100}/></label>
        <label className="block text-sm font-medium">Query description *<textarea rows={5} className={field} value={description} onChange={e=>setDescription(e.target.value)} required maxLength={4000}/></label>
        <button disabled={busy} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"><Send className="inline h-4 w-4 mr-2"/>{busy?'Submitting…':'Submit query'}</button>
        {success && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{success}</p>}
      </form>:<section className="space-y-4">
        <div className="flex flex-wrap gap-3 items-center"><h3 className="font-semibold text-lg">My queries</h3><input aria-label="Search your query ID" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Search query ID or event" value={search} onChange={e=>setSearch(e.target.value)}/><button onClick={()=>void refresh()} disabled={loading} className="ml-auto rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw className="inline h-4 w-4 mr-2"/>Refresh</button></div>
        {loading?<p className="text-slate-500">Loading your queries…</p>:queries.length===0?<p className="rounded-xl bg-white p-6 text-slate-500">No queries yet.</p>:queries.filter(q=>(q.id+' '+q.eventName).toLowerCase().includes(search.toLowerCase())).map(q=><article key={q.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-3"><span className="font-bold">#{q.id} · {q.eventName}</span><span className={'ml-auto rounded-full px-3 py-1 text-xs font-medium '+(q.resolutionStatus==='Resolved'?'bg-emerald-100 text-emerald-800':'bg-amber-100 text-amber-800')}>{q.resolutionStatus}</span></div>
          <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{q.description}</p>
          <div className="rounded-lg bg-slate-50 p-4"><p className="font-semibold text-sm">{q.responseVersion && q.responseVersion > 1 ? 'Updated organizer response' : q.responseSource === 'Automatic FAQ' ? 'Automatic FAQ response' : 'Organizer response'}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">{q.organizerResponse ?? 'Awaiting organizer response.'}</p>{q.respondedAt && <p className="mt-2 text-xs text-slate-500">{new Date(q.respondedAt).toLocaleString()}</p>}</div>
        </article>)}
      </section>}
      <footer className="text-center text-xs text-slate-500">EventAssist AI · Developed by Madhumitha S.</footer>
    </main>
  </div>;
}
