import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, Plus, Pencil, RefreshCw } from 'lucide-react';
import { api } from '../api/apiService';
import { CATEGORIES, type EventFAQ, type FAQInput, type Category } from '../types';

const empty: FAQInput = {
  eventName: '', category: 'Certificate', question: '', answer: '', approved: false, autoReplyEnabled: false,
};
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100';

export function FAQManagement() {
  const [faqs, setFaqs] = useState<EventFAQ[]>([]);
  const [form, setForm] = useState<FAQInput>(empty);
  const [editing, setEditing] = useState<number | undefined>();
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try { setFaqs((await api.getFAQs()).faqs); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load FAQs.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  const filtered = faqs.filter(faq =>
    [faq.eventName, faq.category, faq.question, faq.answer].some(value =>
      value.toLowerCase().includes(search.trim().toLowerCase())));
  function reset() { setForm({ ...empty }); setEditing(undefined); }
  function edit(faq: EventFAQ) {
    const { id, eventName, category, question, answer, approved, autoReplyEnabled } = faq;
    setEditing(id); setForm({ eventName, category, question, answer, approved, autoReplyEnabled });
    setNotice(''); setError('');
  }
  function change<K extends keyof FAQInput>(key: K, value: FAQInput[K]) {
    setForm(old => {
      const next = { ...old, [key]: value };
      if (key !== 'approved' && key !== 'autoReplyEnabled') {
        next.approved = false;
        next.autoReplyEnabled = false;
      }
      if (!next.approved) next.autoReplyEnabled = false;
      return next;
    });
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true); setError(''); setNotice('');
    try {
      const saved = await api.saveFAQ(form, editing);
      setFaqs(old => [...old.filter(f => f.id !== saved.id), saved].sort((a, b) =>
        a.eventName.localeCompare(b.eventName) || a.category.localeCompare(b.category) || a.id - b.id));
      setNotice(editing === undefined ? 'FAQ created successfully.' : 'FAQ updated successfully.');
      reset();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save FAQ.'); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">FAQ Management</h1>
        <p className="mt-1 text-sm text-slate-500">Maintain verified answers for each event.</p>
      </div>
      <button type="button" onClick={() => void load()} disabled={loading || saving}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50">
        <RefreshCw className="h-4 w-4" /> Refresh
      </button>
    </div>
    <p className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
      Approved FAQs can be used as reply drafts. Enable automatic replies only for verified, general questions. Exact matches may be published automatically; emails are not sent yet.
    </p>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <form onSubmit={save} className="space-y-4 self-start rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2 text-lg font-semibold text-slate-900"><Plus className="h-5 w-5 text-blue-600" />{editing === undefined ? 'Add FAQ' : 'Edit FAQ'}</div>
        <fieldset disabled={saving} className="space-y-4">
          <label className="block space-y-1 text-sm font-medium">Event name
            <input className={field} required maxLength={150} value={form.eventName} onChange={e => change('eventName', e.target.value)} placeholder="IEEE Conference" />
          </label>
          <p className="text-xs text-slate-500">Use the same event name as participant submissions.</p>
          <label className="block space-y-1 text-sm font-medium">Category
            <select className={field} value={form.category} onChange={e => change('category', e.target.value as Category)}>
              {CATEGORIES.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-sm font-medium">Question
            <input className={field} required maxLength={500} value={form.question} onChange={e => change('question', e.target.value)} placeholder="When will certificates be available?" />
          </label>
          <label className="block space-y-1 text-sm font-medium">Verified answer
            <textarea className={field} rows={5} required maxLength={4000} value={form.answer} onChange={e => change('answer', e.target.value)} placeholder="Enter the official event-specific answer." />
          </label>
          <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm">
            <input type="checkbox" className="mt-1" checked={form.approved} onChange={e => change('approved', e.target.checked)} />
            <span>I have verified this answer and approve it for organizer reuse.</span>
          </label>
          <label className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">
            <input type="checkbox" className="mt-1" disabled={!form.approved} checked={form.autoReplyEnabled}
              onChange={e => change('autoReplyEnabled', e.target.checked)} />
            <span>Enable automatic reply for this FAQ. Use only for general information that requires no participant-specific verification.</span>
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={!form.eventName.trim() || !form.question.trim() || !form.answer.trim()}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50">
              {saving ? 'Saving…' : editing === undefined ? 'Save FAQ' : 'Save changes'}
            </button>
            {editing !== undefined && <button type="button" onClick={reset} className="rounded-lg border border-slate-300 px-4 py-2">Cancel</button>}
          </div>
        </fieldset>
      </form>
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Event knowledge base</h2>
          <span className="text-sm text-slate-500">{faqs.length} entries · {faqs.filter(f => f.approved).length} approved</span>
        </div>
        <input aria-label="Search FAQs" placeholder="Search event, category or question" className={`${field} mt-4`} value={search} onChange={e => setSearch(e.target.value)} />
        <div className="mt-4 divide-y divide-slate-200">
          {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading FAQs…</p> :
            filtered.length === 0 ? <div className="py-10 text-center text-slate-500"><BookOpen className="mx-auto mb-2 h-8 w-8" />{error ? 'Unable to load entries.' : 'No matching FAQs.'}</div> :
            filtered.map(faq => <article key={faq.id} className="space-y-2 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-blue-700">{faq.eventName} · {faq.category}</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${faq.approved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{faq.approved ? (faq.autoReplyEnabled ? 'Automatic reply enabled' : 'Approved · manual only') : 'Draft'}</span>
              </div>
              <p className="break-words font-semibold text-slate-900">{faq.question}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-slate-600">{faq.answer}</p>
              <button disabled={saving} type="button" onClick={() => edit(faq)} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700"><Pencil className="h-4 w-4" /> Edit / change approval</button>
            </article>)}
        </div>
      </section>
    </div>
  </div>;
}
