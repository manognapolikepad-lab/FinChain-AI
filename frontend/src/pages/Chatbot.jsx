import { useState } from 'react';
import api from '../api';

export default function Chatbot() {
  const [messages, setMessages] = useState([{ from: 'bot', text: 'Hi! Ask me anything about your finances.' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    if (!input.trim()) return;
    const message = input.trim();
    const userMsg = { from: 'user', text: message };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/chat', { message });
      setMessages((m) => [...m, { from: 'bot', text: res.data.reply }]);
    } catch (err) {
      setError(err.response?.data?.msg || 'Could not reach the AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8 max-w-4xl mx-auto flex flex-col h-screen">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Assistant</p>
      <h1 className="mt-2 mb-5 font-serif text-3xl font-semibold text-[#132420]">Finance Chatbot</h1>
      <div className="flex-1 min-h-0 overflow-y-auto rounded-xl border border-base-border bg-base-panel p-5 mb-4 shadow-card">
        {messages.map((m, i) => (
          <div key={i} className={`mb-3 ${m.from === 'user' ? 'text-right' : 'text-left'}`}>
            <span className={`inline-block max-w-[80%] px-4 py-2.5 text-sm leading-6 ${m.from === 'user' ? 'rounded-2xl rounded-br-sm bg-brand-teal text-white' : 'rounded-2xl rounded-bl-sm bg-[#ECE7DA] text-[#132420]'}`}>
              {m.text}
            </span>
          </div>
        ))}
        {loading && <p className="text-sm text-[#63716B]">Thinking...</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}
      </div>
      <div className="flex gap-2">
        <input className="flex-1 rounded-lg border border-base-border bg-base-panel px-4 py-3 outline-none focus:border-brand-teal" value={input}
          placeholder="Ask about spending, tax, or savings..."
          onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()} />
        <button onClick={send} disabled={loading || !input.trim()} className="rounded-lg bg-brand-teal px-5 font-semibold text-white disabled:opacity-50">Send</button>
      </div>
    </div>
  );
}