import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api';
import { useAuth } from '../contexts/AuthContext.jsx';
import { supabase } from '../lib/supabase';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi! Ask me anything about your finances.',
};

export default function Chatbot() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState('');
  const messageListRef = useRef(null);

  const appendUnique = useCallback((message) => {
    setMessages((current) => (
      current.some((item) => item.id === message.id) ? current : [...current, message]
    ));
  }, []);

  useEffect(() => {
    if (!supabase || !user?.id) return undefined;
    let active = true;

    supabase
      .from('chat_messages')
      .select('id,role,content,created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(100)
      .then(({ data, error: loadError }) => {
        if (!active) return;
        if (loadError) {
          setError(loadError.message);
          return;
        }
        setMessages(data?.length ? data : [INITIAL_MESSAGE]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    const channel = supabase
      .channel(`chat:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `user_id=eq.${user.id}` },
        ({ new: message }) => {
          if (active) appendUnique(message);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [appendUnique, user?.id]);

  useEffect(() => {
    messageListRef.current?.scrollTo({ top: messageListRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (event) => {
    event?.preventDefault();
    const content = input.trim();
    if (!content || loading || loadingHistory || content.length > 10000) return;
    setInput('');
    setLoading(true);
    setError('');

    try {
      const { data: userMessage, error: insertError } = await supabase
        .from('chat_messages')
        .insert({ user_id: user.id, role: 'user', content })
        .select('id,role,content,created_at')
        .single();
      if (insertError) throw insertError;
      appendUnique(userMessage);

      const { data } = await api.post('/ai/chat', { message: content });
      const { data: assistantMessage, error: assistantError } = await supabase
        .from('chat_messages')
        .insert({ user_id: user.id, role: 'assistant', content: data.reply })
        .select('id,role,content,created_at')
        .single();
      if (assistantError) throw assistantError;
      appendUnique(assistantMessage);
    } catch (requestError) {
      setError(requestError.response?.data?.msg || requestError.message || 'Could not reach the AI assistant.');
      setInput(content);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-0 flex-1 p-4 pt-16 sm:p-6 sm:pt-16 md:p-8 max-w-4xl mx-auto flex flex-col h-screen">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-gold">Assistant</p>
      <h1 className="mt-2 mb-5 font-serif text-3xl font-semibold text-[#132420]">Finance Chatbot</h1>
      <div ref={messageListRef} aria-live="polite" className="flex-1 min-h-0 overflow-y-auto rounded-xl border border-base-border bg-base-panel p-5 mb-4 shadow-card">
        {loadingHistory && <p role="status" className="mb-3 text-sm text-[#63716B]">Loading conversation…</p>}
        {messages.map((message) => (
          <div key={message.id} className={`mb-3 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
            <span className={`inline-block max-w-[80%] px-4 py-2.5 text-sm leading-6 ${message.role === 'user' ? 'rounded-2xl rounded-br-sm bg-brand-teal text-white' : 'rounded-2xl rounded-bl-sm bg-[#ECE7DA] text-[#132420]'}`}>
              {message.content}
            </span>
          </div>
        ))}
        {loading && <p role="status" className="animate-pulse text-sm text-[#63716B]">Thinking…</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
      <form className="flex gap-2" onSubmit={send}>
        <input
          className="flex-1 rounded-lg border border-base-border bg-base-panel px-4 py-3 outline-none focus:border-brand-teal"
          value={input}
          maxLength={10000}
          placeholder="Ask about spending, tax, or savings..."
          onChange={(event) => setInput(event.target.value)}
          aria-label="Message the finance assistant"
        />
        <button type="submit" disabled={loading || loadingHistory || !input.trim()} className="rounded-lg bg-brand-teal px-5 font-semibold text-white disabled:opacity-50">
          {loading ? 'Sending…' : 'Send'}
        </button>
      </form>
    </div>
  );
}
