import { useCallback, useEffect, useState } from 'react';
import { MessageCircle, Bell, Camera, GraduationCap, Settings as SettingsIcon, Droplets, Utensils, Star, X, Timer } from 'lucide-react';
import { t, isRTL, type LangCode } from '@/lib/i18n';
import { speechSupported, useSpeech } from '@/lib/speech';
import ChatScreen from '@/screens/ChatScreen';
import RemindersScreen from '@/screens/RemindersScreen';
import CameraScreen from '@/screens/CameraScreen';
import GuidesScreen from '@/screens/GuidesScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import type { Reminder } from '@/lib/supabase';

type Tab = 'chat' | 'reminders' | 'camera' | 'guides' | 'settings';

function detectLang(): LangCode {
  const nav = navigator.language.slice(0, 2);
  const supported: LangCode[] = ['en', 'es', 'hi', 'ar', 'fr', 'pt', 'zh', 'sw', 'bn', 'ru'];
  return (supported.find((s) => s === nav) ?? 'en') as LangCode;
}

function loadLang(): LangCode {
  try {
    const saved = localStorage.getItem('hubai-lang') as LangCode | null;
    if (saved) return saved;
  } catch {
    /* ignore */
  }
  return detectLang();
}

function loadSpeak(): boolean {
  try {
    return localStorage.getItem('hubai-speak') !== '0';
  } catch {
    return true;
  }
}

export default function App() {
  const [lang, setLang] = useState<LangCode>(loadLang);
  const [speakAnswers, setSpeakAnswers] = useState<boolean>(loadSpeak);
  const [tab, setTab] = useState<Tab>('chat');
  const [alert, setAlert] = useState<Reminder | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { speak } = useSpeech(lang);
  const dict = t(lang);
  const rtl = isRTL(lang);

  useEffect(() => {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang, rtl]);

  const updateLang = (l: LangCode) => {
    setLang(l);
    try {
      localStorage.setItem('hubai-lang', l);
    } catch {
      /* ignore */
    }
  };

  const updateSpeak = (v: boolean) => {
    setSpeakAnswers(v);
    try {
      localStorage.setItem('hubai-speak', v ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  const handleFired = useCallback(
    (r: Reminder) => {
      setAlert(r);
      setRefreshKey((k) => k + 1);
      const body =
        r.type === 'water'
          ? dict.reminders.alertBody
          : r.type === 'meal'
            ? dict.reminders.alertBodyMeal
            : `${dict.reminders.alertBodyCustom}: ${r.title}`;
      if (speakAnswers) speak(`${dict.reminders.alertTitle}. ${body}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const tabs: { id: Tab; icon: typeof MessageCircle; label: string }[] = [
    { id: 'chat', icon: MessageCircle, label: dict.nav.chat },
    { id: 'reminders', icon: Bell, label: dict.nav.reminders },
    { id: 'camera', icon: Camera, label: dict.nav.camera },
    { id: 'guides', icon: GraduationCap, label: dict.nav.guides },
    { id: 'settings', icon: SettingsIcon, label: dict.nav.settings },
  ];

  const alertIcon =
    alert?.type === 'water' ? (
      <Droplets className="w-10 h-10 text-sky-600" />
    ) : alert?.type === 'meal' ? (
      <Utensils className="w-10 h-10 text-amber-600" />
    ) : (
      <Star className="w-10 h-10 text-teal-600" />
    );

  const alertBody =
    alert?.type === 'water'
      ? dict.reminders.alertBody
      : alert?.type === 'meal'
        ? dict.reminders.alertBodyMeal
        : `${dict.reminders.alertBodyCustom}: ${alert?.title ?? ''}`;

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} className="h-dvh flex flex-col bg-gradient-to-b from-teal-50 via-slate-50 to-white text-slate-900">
      <header className="shrink-0 px-4 pt-4 pb-2 text-center">
        <h1 className="text-xl font-bold text-teal-800 tracking-tight">{dict.appName}</h1>
        <p className="text-xs text-slate-500 mt-0.5">{dict.tagline}</p>
      </header>

      <main className="flex-1 min-h-0">
        {tab === 'chat' && <ChatScreen lang={lang} speakAnswers={speakAnswers} />}
        {tab === 'reminders' && (
          <RemindersScreen lang={lang} onFired={handleFired} refreshKey={refreshKey} />
        )}
        {tab === 'camera' && (
          <CameraScreen lang={lang} onSpeak={(text) => speakAnswers && speak(text)} />
        )}
        {tab === 'guides' && <GuidesScreen lang={lang} />}
        {tab === 'settings' && (
          <SettingsScreen
            lang={lang}
            setLang={updateLang}
            speakAnswers={speakAnswers}
            setSpeakAnswers={updateSpeak}
            voiceAvailable={speechSupported()}
          />
        )}
      </main>

      {alert && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 pb-24" role="alertdialog" aria-label={dict.reminders.alertTitle}>
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 text-center animate-[slideUp_0.25s_ease]">
            <div className="mx-auto w-20 h-20 rounded-full bg-teal-50 flex items-center justify-center mb-4">
              {alertIcon}
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{dict.reminders.alertTitle}</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{alert.title}</p>
            <p className="text-slate-600 mt-1">{alertBody}</p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setAlert(null)}
                className="flex-1 h-14 rounded-2xl bg-teal-600 text-white font-semibold text-base active:scale-95 transition flex items-center justify-center gap-2"
              >
                <X className="w-5 h-5" />
                {dict.reminders.dismiss}
              </button>
              <button
                onClick={() => {
                  setAlert(null);
                  setRefreshKey((k) => k + 1);
                }}
                className="flex-1 h-14 rounded-2xl bg-slate-100 text-slate-700 font-semibold text-base active:scale-95 transition flex items-center justify-center gap-2"
              >
                <Timer className="w-5 h-5" />
                {dict.reminders.snooze}
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="shrink-0 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="flex">
          {tabs.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center gap-0.5 pt-2 pb-2 min-h-[64px] transition-colors ${
                tab === id ? 'text-teal-700' : 'text-slate-400'
              }`}
            >
              <span
                className={`w-12 h-8 rounded-full flex items-center justify-center transition-colors ${
                  tab === id ? 'bg-teal-50' : ''
                }`}
              >
                <Icon className="w-6 h-6" />
              </span>
              <span className="text-[11px] font-medium">{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
