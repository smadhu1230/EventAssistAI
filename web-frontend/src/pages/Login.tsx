import { useState, type FormEvent } from 'react';
import { Bot, ShieldCheck } from 'lucide-react';
import { api } from '../api/apiService';
import type { Account } from '../types';

export function Login({ onLogin, error }: { onLogin: (account: Account) => void; error: string }) {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const user = register ? await api.register(name, email, password) : await api.login(email, password);
      setPassword(''); onLogin(user);
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Unable to sign in.'); }
    finally { setBusy(false); }
  }
  const field = 'w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-400';
  return <main className="min-h-screen bg-slate-100 flex items-center justify-center p-5">
    <div className="w-full max-w-4xl overflow-hidden rounded-2xl shadow-xl border border-slate-200 md:grid md:grid-cols-2">
      <div className="bg-[#0B1F3A] p-10 text-white flex flex-col justify-between gap-12">
        <div><Bot className="h-10 w-10 text-blue-400 mb-5"/><h1 className="text-3xl font-bold">EventAssist AI</h1><p className="mt-3 text-blue-100">Intelligent event query management.</p></div>
        <div className="space-y-4 text-sm"><p><ShieldCheck className="inline h-5 w-5 mr-2 text-blue-300"/> Participants track their own queries.</p><p><ShieldCheck className="inline h-5 w-5 mr-2 text-blue-300"/> Organizers manage reviews and replies.</p></div>
      </div>
      <form onSubmit={submit} className="bg-white p-8 space-y-5">
        <h2 className="text-2xl font-bold text-slate-900">{register ? 'Create participant account' : 'Sign in'}</h2>
        {register && <label className="block text-sm font-medium">Name<input className={field} value={name} onChange={e=>setName(e.target.value)} required maxLength={100} autoComplete="name"/></label>}
        <label className="block text-sm font-medium">Email<input className={field} value={email} onChange={e=>setEmail(e.target.value)} type="email" required maxLength={254} autoComplete="email"/></label>
        <label className="block text-sm font-medium">Password<input className={field} value={password} onChange={e=>setPassword(e.target.value)} type="password" required minLength={register ? 12 : 1} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'}/></label>
        {register && <p className="text-xs text-slate-500">Use 12 or more characters. Email ownership and event registration are not verified in this local prototype.</p>}
        {(message || error) && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{message || error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
        <button type="button" disabled={busy} onClick={()=>{setRegister(v=>!v);setMessage('');setPassword('');}} className="w-full text-sm text-blue-600">{register ? 'Already registered? Sign in' : 'New participant? Create account'}</button>
        <p className="text-xs text-slate-500 text-center">Admin accounts are created by the project owner.</p>
      </form>
    </div>
  </main>;
}
