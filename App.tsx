import { useState } from 'react';
import {
  Send, Plus, Menu, X, Globe, Sparkles,
  MessageCircle, Mic, Bot, User
} from 'lucide-react';

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

const languages = [
  'English', 'తెలుగు', 'हिन्दी', 'اردو',
  'العربية', 'Français', 'Español', '中文'
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('English');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  function newChat() {
    setMessages([]);
    setPrompt('');
  }

 async function sendMessage() {
  const question = prompt.trim();
  if (!question || loading) return;
   setMessages(previous => [
  ...previous,
  { role: 'user', content: question }
]);
setPrompt('');
setLoading(true);
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: question })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Gemini connection failed');
    }

    setMessages(previous => [
      ...previous,
      {
        role: 'assistant',
        content: data.reply
      }
    ]);
  } catch (error) {
    setMessages(previous => [
      ...previous,
      {
        role: 'assistant',
        content: error instanceof Error
          ? error.message
          : 'Something went wrong.'
      }
    ]);
  } finally {
    setLoading(false);
  }
}
    const question = prompt.trim();
    if (!question || loading) return;

    setMessages(previous => [
      ...previous,
      { role: 'user', content: question }
    ]);
    setPrompt('');
    setLoading(true);

    // AI connection will be added in the next stage.
    setMessages(previous => [
      ...previous,
      {
        role: 'assistant',
        content: 'Welcome to HubAI! Your AI assistant interface is ready. AI connection is coming next.'
      }
    ]);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      <aside className={`${menuOpen ? 'flex' : 'hidden'} md:flex fixed md:static z-20 inset-y-0 left-0 w-72 bg-slate-900 border-r border-slate-800 p-5 flex-col`}>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <Sparkles className="text-white" />
            </div>
            <span className="text-2xl font-bold">HubAI</span>
          </div>
          <button onClick={() => setMenuOpen(false)} className="md:hidden">
            <X />
          </button>
        </div>

        <button onClick={newChat} className="flex items-center gap-3 w-full p-3 rounded-xl bg-blue-600 hover:bg-blue-500">
          <Plus size={20} /> New Chat
        </button>

        <div className="mt-8 text-xs uppercase tracking-widest text-slate-500">
          Your workspace
        </div>
        <div className="mt-4 text-sm text-slate-400">
          <MessageCircle className="inline mr-2" size={17} />
          Chat history
        </div>

        <div className="mt-auto text-xs text-slate-500">
          One AI. Every Language. Everyone.
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-screen">
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setMenuOpen(true)}>
              <Menu />
            </button>
            <span className="font-semibold">HubAI Assistant</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Globe size={18} className="text-cyan-400" />
            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg p-2"
            >
              {languages.map(lang => (
                <option key={lang}>{lang}</option>
              ))}
            </select>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <div className="min-h-[65vh] flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-xl shadow-blue-900/40">
                <Bot size={42} />
              </div>

              <h1 className="text-4xl md:text-5xl font-bold mt-7">
                Welcome to <span className="text-cyan-400">HubAI</span>
              </h1>

              <p className="text-slate-400 mt-4 max-w-lg">
                One AI. Every Language. Everyone.
                Your world of possibilities starts here.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-10 w-full max-w-xl">
                {[
                  'Explain something to me',
                  'Help me learn a new skill',
                  'Write something for me',
                  'Translate into another language'
                ].map(item => (
                  <button
                    key={item}
                    onClick={() => setPrompt(item)}
                    className="text-left p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500 text-sm"
                  >
                    <Sparkles size={17} className="text-cyan-400 mb-2" />
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 py-6">
              {messages.map((message, index) => (
                <div key={index} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {message.role === 'assistant' && (
                    <div className="w-9 h-9 shrink-0 rounded-xl bg-blue-600 flex items-center justify-center">
                      <Bot size={20} />
                    </div>
                  )}
                  <div className={`max-w-[85%] rounded-2xl p-4 whitespace-pre-wrap ${message.role === 'user' ? 'bg-blue-600' : 'bg-slate-900 border border-slate-800'}`}>
                    {message.content}
                  </div>
                  {message.role === 'user' && (
                    <div className="w-9 h-9 shrink-0 rounded-xl bg-slate-700 flex items-center justify-center">
                      <User size={20} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="p-4 border-t border-slate-800">
          <div className="max-w-3xl mx-auto flex items-end gap-2 bg-slate-900 border border-slate-700 rounded-2xl p-2">
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message HubAI..."
              rows={1}
              className="flex-1 bg-transparent outline-none resize-none p-3 text-white placeholder:text-slate-500"
            />
            <button
              onClick={sendMessage}
              disabled={!prompt.trim() || loading}
              className="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 flex items-center justify-center"
            >
              <Send size={20} />
            </button>
          </div>
          <p className="text-center text-xs text-slate-600 mt-3">
            HubAI is a developing platform. AI responses require an AI connection.
          </p>
        </div>
      </main>
    </div>
  );
}
