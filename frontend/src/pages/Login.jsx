import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Waves from '../components/Waves';
import { requireSupabase, supabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { syncSession } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { error: authError } = await requireSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;
      if (!await syncSession()) throw new Error('Supabase did not return an active session.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#05070d] relative overflow-hidden">
      <Waves
        lineColor="rgba(16, 185, 129, 0.3)"
        backgroundColor="rgba(5, 7, 13, 0.8)"
        waveSpeedX={0.0125}
        waveSpeedY={0.01}
        waveAmpX={40}
        waveAmpY={20}
        friction={0.9}
        tension={0.01}
        maxCursorMove={120}
        xGap={12}
        yGap={36}
      />
      <form onSubmit={handleSubmit} className="relative z-10 w-full max-w-sm rounded-2xl border border-white/10 bg-[#0b1117]/90 p-8 shadow-2xl backdrop-blur-sm">
        <div className="mb-6 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-400">Secure workspace</p>
          <h1 className="mt-2 text-2xl font-bold text-white">FinChain AI</h1>
        </div>
        {!supabaseConfigured && <p role="alert" className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</p>}
        {error && <p className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        <input className="mb-3 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" type="email" placeholder="Email"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="mb-4 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" type="password" placeholder="Password"
          value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button disabled={loading} className="w-full rounded-lg bg-emerald-400 py-2.5 font-semibold text-slate-950 disabled:opacity-60">{loading ? 'Signing in...' : 'Sign in'}</button>
        <p className="mt-4 text-center text-sm text-slate-400">No account? <Link to="/signup" className="text-emerald-400 hover:text-emerald-300">Create one</Link></p>
      </form>
    </div>
  );
}