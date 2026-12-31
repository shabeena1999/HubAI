import { useState, useRef, useEffect } from 'react';
import {
  Send, Plus, Menu, X, Globe, Sparkles,
  MessageCircle, Bot, User, Mic, Volume2,
  VolumeX, Camera
} from 'lucide-react';

type Message = {
  role: 'user' | 'assistant';
  content: string;
  image?: string;
};

type Chat = {
  id: string;
  title: string;
  messages: Message[];
};

const languages = [
  'English', 'తెలుగు', 'हिन्दी', 'اردو',
  'العربية', 'Français', 'Español', '中文'
];

const languageCodes: Record<string, string> = {
  English: 'en-US',
  తెలుగు: 'te-IN',
  हिन्दी: 'hi-IN',
  اردو: 'ur-PK',
  العربية: 'ar-SA',
  Français: 'fr-FR',
  Español: 'es-ES',
  中文: 'zh-CN'
};

function loadChats(): Chat[] {
  try {
    return JSON.parse(localStorage.getItem('hubai_chats') || '[]');
  } catch {
    return [];
  }
}

export default function App() {
  const [chats, setChats] = useState<Chat[]>(loadChats);

  const [currentChatId, setCurrentChatId] = useState<string | null>(() => {
    const saved = loadChats();
    return saved[0]?.id || null;
  });

  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = loadChats();
    return saved[0]?.messages || [];
  });

  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('English');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceReply, setVoiceReply] = useState(true);
  const [photo, setPhoto] = useState('');
  const [photoType, setPhotoType] = useState('image/jpeg');

  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('hubai_chats', JSON.stringify(chats));
  }, [chats]);

  function saveChat(chatId: string, chatMessages: Message[]) {
    const newChatData: Chat = {
      id: chatId,
      title: (
        chatMessages.find(item => item.role === 'user')?.content ||
        'New Chat'
      ).slice(0, 35),
      messages: chatMessages
    };

    setChats(previous => [
      newChatData,
      ...previous.filter(chat => chat.id !== chatId)
    ]);
  }

  function newChat() {
    window.speechSynthesis?.cancel();
    setCurrentChatId(null);
    setMessages([]);
    setPrompt('');
    setPhoto('');
    setMenuOpen(false);
  }

  function openChat(chat: Chat) {
    window.speechSynthesis?.cancel();
    setCurrentChatId(chat.id);
    setMessages(chat.messages);
    setPrompt('');
    setPhoto('');
    setMenuOpen(false);
  }

  function speak(text: string) {
    if (!voiceReply || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = languageCodes[language] || 'en-US';
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
  }

  function startListening() {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Voice input is not supported. Please try Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = languageCodes[language] || 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setListening(true);

    recognition.onresult = (event: any) => {
      setPrompt(event.results[0][0].transcript);
    };

    recognition.onerror = () => {
      setListening(false);
      alert('Please check microphone permission.');
    };

    recognition.onend = () => setListening(false);
    recognition.start();
  }

  function handlePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Please choose a photo smaller than 5 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];

      setPhoto(base64);
      setPhotoType(file.type);
    };

    reader.onerror = () => alert('Could not read this photo.');

    reader.readAsDataURL(file);
    event.target.value = '';
  }

  async function sendMessage() {
    const question = prompt.trim();
    if ((!question && !photo) || loading) return;

    const imagePreview = photo
      ? `data:${photoType};base64,${photo}`
      : undefined;

    const userQuestion = question ||
      'Please identify the objects in this photo and explain them.';

    const chatId = currentChatId || Date.now().toString();

    setCurrentChatId(chatId);

    const userMessage: Message = {
      role: 'user',
      content: userQuestion,
      image: imagePreview
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    saveChat(chatId, updatedMessages);

    setPrompt('');
    setPhoto('');
    setLoading(true);

    try {
      const response = await fetch(
        'https://hubai.jabisk969.workers.dev/api/chat',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            history: messages.map(item => ({
              role: item.role,
              content: item.content
            })),
            message: `IMPORTANT: You MUST reply ONLY in ${language} language. Do not reply in English. Use simple, natural, conversational ${language}. ${userQuestion}`,
            ...(imagePreview ? {
              imageBase64: imagePreview.split(',')[1],
              mimeType: photoType
            } : {})
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gemini connection failed');
      }

      const answer = data.reply || 'No response received';

      const completedMessages = [
        ...updatedMessages,
        { role: 'assistant' as const, content: answer }
      ];

      setMessages(completedMessages);
      saveChat(chatId, completedMessages);

      speak(answer);

    } catch (error) {
      const failedMessages = [
        ...updatedMessages,
        {
          role: 'assistant' as const,
          content: error instanceof Error
            ? error.message
            : 'Something went wrong.'
        }
      ];

      setMessages(failedMessages);
      saveChat(chatId, failedMessages);

    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080510] text-white flex">

      <aside className={`${menuOpen ? 'flex' : 'hidden'} md:flex fixed md:static z-20 inset-y-0 left-0 w-72 bg-[#10091c] border-r border-purple-900/40 p-5 flex-col`}>

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-800 flex items-center justify-center shadow-lg shadow-purple-900/40">
              <Sparkles className="text-white" />
            </div>
            <span className="text-2xl font-bold">HubAI</span>
          </div>

          <button onClick={() => setMenuOpen(false)} className="md:hidden">
            <X />
          </button>
        </div>

        <button onClick={newChat} className="flex items-center gap-3 w-full p-3 rounded-xl bg-purple-600 hover:bg-purple-500 transition shadow-lg shadow-purple-900/20">
          <Plus size={20} /> New Chat
        </button>

        <div className="mt-8 text-xs uppercase tracking-widest text-purple-300/50">
          Your workspace
        </div>

        <div className="mt-4 text-sm text-slate-400">
          <MessageCircle className="inline mr-2" size={17} />
          Chat history
        </div>

        <div className="mt-3 flex-1 overflow-y-auto space-y-2">
          {chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => openChat(chat)}
              className={`w-full text-left p-3 rounded-xl text-sm truncate transition ${
                currentChatId === chat.id
                  ? 'bg-purple-900/50 text-white border border-purple-700/50'
                  : 'text-slate-400 hover:bg-purple-950/50 hover:text-white'
              }`}
            >
              <MessageCircle className="inline mr-2" size={15} />
              {chat.title}
            </button>
          ))}
        </div>

        <div className="mt-4 text-xs text-purple-300/50">
          One AI. Every Language. Everyone.
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-screen">

        <header className="h-16 border-b border-purple-900/40 bg-[#0d0715] flex items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setMenuOpen(true)}>
              <Menu />
            </button>
            <span className="font-semibold">HubAI Assistant</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Globe size={18} className="text-purple-400" />

            <select
              value={language}
              onChange={e => {
                setLanguage(e.target.value);
                window.speechSynthesis?.cancel();
              }}
              className="bg-[#1a1028] border border-purple-800/60 rounded-lg p-2 text-white outline-none"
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

              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-violet-800 flex items-center justify-center shadow-xl shadow-purple-900/40">
                <Bot size={42} />
              </div>

              <h1 className="text-4xl md:text-5xl font-bold mt-7">
                Welcome to <span className="text-purple-400">HubAI</span>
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
                    className="text-left p-4 rounded-xl bg-[#140c20] border border-purple-900/40 hover:border-purple-500 transition text-sm"
                  >
                    <Sparkles size={17} className="text-purple-400 mb-2" />
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 py-6">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' && (
                    <div className="w-9 h-9 shrink-0 rounded-xl bg-purple-600 flex items-center justify-center">
                      <Bot size={20} />
                    </div>
                  )}

                  <div className={`max-w-[85%] rounded-2xl p-4 whitespace-pre-wrap ${
                    message.role === 'user'
                      ? 'bg-purple-600'
                      : 'bg-[#160d23] border border-purple-900/50'
                  }`}>
                    {message.image && (
                      <img
                        src={message.image}
                        alt="Uploaded photo"
                        className="max-w-full max-h-64 rounded-xl mb-3"
                      />
                    )}
                    {message.content}
                  </div>

                  {message.role === 'user' && (
                    <div className="w-9 h-9 shrink-0 rounded-xl bg-purple-950 border border-purple-800 flex items-center justify-center">
                      <User size={20} />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <p className="text-sm text-purple-300 animate-pulse">
                  HubAI is thinking...
                </p>
              )}
            </div>
          )}
        </section>

        <div className="p-4 border-t border-purple-900/40 bg-[#0d0715]">

          {photo && (
            <div className="max-w-3xl mx-auto mb-3 flex items-center gap-3">
              <img
                src={`data:${photoType};base64,${photo}`}
                alt="Selected photo"
                className="w-20 h-20 object-cover rounded-xl"
              />
              <span className="text-sm text-slate-300">Photo ready</span>
              <button
                onClick={() => setPhoto('')}
                className="text-red-400 text-sm"
              >
                Remove
              </button>
            </div>
          )}

          <div className="max-w-3xl mx-auto flex items-end gap-2 bg-[#170e24] border border-purple-800/50 rounded-2xl p-2 focus-within:border-purple-500 transition">

            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhoto}
              className="hidden"
            />

            <button
              onClick={() => fileInput.current?.click()}
              disabled={loading}
              title="Take or choose a photo"
              className="w-11 h-11 shrink-0 rounded-xl bg-purple-950 hover:bg-purple-900 flex items-center justify-center"
            >
              <Camera size={20} />
            </button>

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
              className="flex-1 min-w-0 bg-transparent outline-none resize-none p-3 text-white placeholder:text-purple-300/40"
            />

            <button
              onClick={startListening}
              disabled={listening || loading}
              title="Speak to HubAI"
              className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${
                listening
                  ? 'bg-red-600'
                  : 'bg-purple-950 hover:bg-purple-900'
              }`}
            >
              <Mic size={20} />
            </button>

            <button
              onClick={() => setVoiceReply(!voiceReply)}
              title={voiceReply ? 'Turn voice off' : 'Turn voice on'}
              className="w-11 h-11 shrink-0 rounded-xl bg-purple-950 hover:bg-purple-900 flex items-center justify-center"
            >
              {voiceReply ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>

            <button
              onClick={sendMessage}
              disabled={(!prompt.trim() && !photo) || loading}
              className="w-11 h-11 shrink-0 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 flex items-center justify-center shadow-lg shadow-purple-900/30"
            >
              <Send size={20} />
            </button>

          </div>

          <p className="text-center text-xs text-purple-300/40 mt-3">
            HubAI uses Gemini for AI responses.
          </p>
        </div>
      </main>
    </div>
  );
}
