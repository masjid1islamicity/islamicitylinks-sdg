import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  RefreshCw,
  Calculator,
  X,
  Globe,
  ArrowRight,
  Copy,
  Check,
  Trash2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  AlertTriangle,
  ExternalLink,
  Compass,
  Sprout,
  HeartHandshake,
  Coins,
  Building
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { IslamicityLogo } from './IslamicityLogo';
import { MarkdownMessage } from './assistant/MarkdownMessage';
import { TabType } from '../types';

type AssistantPersona = 'general' | 'zakat' | 'wakaf' | 'sdgs' | 'ibadah';

interface GroundedSource {
  url: string;
  title?: string;
}

interface AssistantAction {
  type: 'navigate' | 'calculation';
  tabId?: string;
  label: string;
  reason?: string;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  sources?: GroundedSource[];
  actions?: AssistantAction[];
  isError?: boolean;
}

const STORAGE_KEY = 'islamicity_virtual_assistant_history_v1';

const PERSONAS: {
  id: AssistantPersona;
  label: string;
  shortDesc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'general',
    label: 'Semua Layanan',
    shortDesc: 'Concierge & panduan lengkap ekosistem IslamicityLink',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  {
    id: 'zakat',
    label: 'Zakat & Pajak',
    shortDesc: 'Hitung nisab/haul otomatis, 8 Asnaf & BSZ pengurang SPT',
    icon: <Coins className="w-3.5 h-3.5" />,
  },
  {
    id: 'wakaf',
    label: 'Wakaf & Qurban NFT',
    shortDesc: 'Simulasi imbal hasil wakaf produktif & sertifikat PDF/NFT',
    icon: <Sprout className="w-3.5 h-3.5" />,
  },
  {
    id: 'sdgs',
    label: 'SDGs & Maqashid',
    shortDesc: 'Dampak sosial SDGs 2030 berbasis 5 Pilar Maqashid Syariah',
    icon: <HeartHandshake className="w-3.5 h-3.5" />,
  },
  {
    id: 'ibadah',
    label: 'Masjid & Kajian',
    shortDesc: 'Jadwal kajian terdekat, alarm masjid & panduan Haji/Umrah',
    icon: <Building className="w-3.5 h-3.5" />,
  },
];

const PERSONA_PROMPTS: Record<AssistantPersona, string[]> = {
  general: [
    'Simulasikan zakat profesi gaji Rp 18 juta dan cicilan Rp 3 juta/bulan',
    'Apa keunggulan Wakaf Tunai NFT & sertifikat PDF stempel digital?',
    'Bagaimana kontribusi IslamicityLink pada target SDGs Umat 2030?',
    'Tunjukkan fitur audit transparansi donasi blockchain dan ekspor PDF',
  ],
  zakat: [
    'Saya punya tabungan Rp 150 juta dan emas 50g, berapa zakat maal saya?',
    'Gaji saya Rp 14 juta/bulan dengan kebutuhan pokok Rp 4 juta, wajib zakat?',
    'Bagaimana cara memakai Bukti Setor Zakat (BSZ) untuk pengurang pajak SPT?',
    'Jelaskan syarat haul dan pembagian 8 Asnaf sesuai QS At-Taubah: 60',
  ],
  wakaf: [
    'Simulasikan manfaat tahunan jika saya berwakaf tunai Rp 5.000.000',
    'Apa perbedaan wakaf tunai produktif, sedekah jariyah, dan qurban NFT?',
    'Bagaimana cara mengunduh sertifikat resmi PDF berstempel digital?',
  ],
  sdgs: [
    'Jelaskan hubungan 5 Pilar Maqashid Syariah dengan 11 tujuan SDGs',
    'Program zakat/wakaf apa yang paling berdampak pada SDG 1 & SDG 4?',
    'Bagaimana cara melacak progres aksi SDGs pribadi dan ekspor laporan PDF?',
  ],
  ibadah: [
    'Cara mengaktifkan alarm pengingat dan sinkronisasi kalender (.ics) kajian masjid',
    'Berikan panduan ringkas rukun, wajib, dan persiapan manasik Umrah',
    'Adab bersedekah agar terjaga keikhlasan dan keberkahan harta',
  ],
};

function createWelcomeMessage(nisabMaalAmount: number): ChatMessage {
  return {
    id: 'init-va-1',
    sender: 'ai',
    text: `Assalamu'alaikum wr. wb.! Saya **IslamicityLink Virtual Assistant**.

Saya terhubung langsung dengan data platform Anda (Nisab Emas 85g saat ini **Rp ${nisabMaalAmount.toLocaleString('id-ID')}**) dan siap membantu:
- **Kalkulasi Presisi**: Zakat Maal, Profesi, Emas, Saham & proyeksi Wakaf Tunai
- **Rekomendasi Cerdas & Aksi Langsung**: Membuka modul terkait dalam 1 klik
- **Pencarian Web & Dalil Terkini**: Aktifkan tombol *Web Grounding* untuk rujukan aktual`,
    timestamp: 'Sekarang',
  };
}

const VALID_TABS: Set<TabType> = new Set([
  'dashboard',
  'islamicity-talks',
  'zakat-blockchain',
  'wakaf-qurban',
  'donations',
  'hajj-umrah',
  'lynk-hub',
  'forum',
  'masjid-finder',
  'analytics-audit',
  'sdgs',
]);

export const AiAssistantDrawer: React.FC = () => {
  const {
    isAiDrawerOpen,
    setIsAiDrawerOpen,
    activeTab,
    setActiveTab,
    language,
    goldPricePerGram,
    nisabMaalAmount,
    blockchainTransactions = [],
    wakafQurbanNfts = [],
    masjids = [],
    kajianAlarms = [],
  } = useApp();

  const [persona, setPersona] = useState<AssistantPersona>('general');
  const [enableWebSearch, setEnableWebSearch] = useState<boolean>(true);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [createWelcomeMessage(nisabMaalAmount)];
  });

  const [inputPrompt, setInputPrompt] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeToolStatus, setActiveToolStatus] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<any>(null);

  const totalContributed = useMemo(
    () => blockchainTransactions.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0),
    [blockchainTransactions]
  );

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }, []);

  const ttsSupported = useMemo(() => {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (isAiDrawerOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAiDrawerOpen, activeToolStatus]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  const readSdgCompletedCount = (): { completed: number; total: number } => {
    try {
      const raw = localStorage.getItem('islamicity_sdg_actions_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return {
            completed: parsed.filter((a: any) => a.completed).length,
            total: parsed.length,
          };
        }
      }
    } catch {
      // ignore
    }
    return { completed: 2, total: 6 };
  };

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setActiveToolStatus(null);
  };

  const handleResetChat = () => {
    handleStopGeneration();
    if (ttsSupported) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
    const fresh = [createWelcomeMessage(nisabMaalAmount)];
    setMessages(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleToggleSpeak = (msg: ChatMessage) => {
    if (!ttsSupported) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = msg.text.replace(/[#*_`>|]/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = language === 'en' ? 'en-US' : language === 'ar' ? 'ar-SA' : 'id-ID';
    utterance.rate = 1.02;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = language === 'en' ? 'en-US' : 'id-ID';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInputPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
      setIsListening(false);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleNavigateAction = (tabId?: string) => {
    if (!tabId) return;
    if (VALID_TABS.has(tabId as TabType)) {
      setActiveTab(tabId as TabType);
      setIsAiDrawerOpen(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputPrompt).trim();
    if (!text || isStreaming) return;

    const nowLabel = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: 'usr_' + Date.now().toString(36),
      sender: 'user',
      text,
      timestamp: nowLabel,
    };

    const aiMsgId = 'ai_' + (Date.now() + 1).toString(36);
    const placeholderAiMsg: ChatMessage = {
      id: aiMsgId,
      sender: 'ai',
      text: '',
      timestamp: nowLabel,
    };

    const historyPayload = [...messages.filter((m) => !m.isError), userMsg].map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg, placeholderAiMsg]);
    if (!textToSend) setInputPrompt('');
    setIsStreaming(true);
    setActiveToolStatus(enableWebSearch ? 'Menghubungkan Gemini 4 & Grounding...' : 'Menganalisis konteks syariah...');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const sdgProgress = readSdgCompletedCount();

    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyPayload,
          persona,
          enableWebSearch,
          language,
          contextSnapshot: {
            goldPricePerGram,
            nisabMaalAmount,
            activeTab,
            txCount: blockchainTransactions.length,
            totalContributed,
            nftCount: wakafQurbanNfts.length,
            savedMasjidCount: masjids.length,
            alarmsCount: kajianAlarms.filter((a) => a.enabled).length,
            sdgCompletedCount: sdgProgress.completed,
            sdgTargetCount: sdgProgress.total,
          },
        }),
      });

      if (!response.ok || !response.body) {
        let errText = `Server merespons status ${response.status}.`;
        try {
          const errJson = await response.json();
          if (errJson?.error || errJson?.message) errText = errJson.error || errJson.message;
        } catch {
          // keep default text
        }
        throw new Error(errText);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulatedText = '';
      let receivedError: string | null = null;

      const processSseFrame = (frame: string) => {
        const lines = frame.split('\n');
        let eventName = 'message';
        let dataStr = '';

        for (const l of lines) {
          if (l.startsWith('event:')) {
            eventName = l.slice(6).trim();
          } else if (l.startsWith('data:')) {
            dataStr += l.slice(5).trim();
          }
        }

        if (!dataStr) return;
        let payload: any;
        try {
          payload = JSON.parse(dataStr);
        } catch {
          return;
        }

        if (eventName === 'delta' && payload.text) {
          setActiveToolStatus(null);
          accumulatedText += payload.text;
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, text: accumulatedText } : m))
          );
        } else if (eventName === 'tool_status') {
          const toolList: string[] = payload.tools || [];
          if (toolList.includes('calculate_zakat')) {
            setActiveToolStatus('Menghitung nisab & kadar zakat presisi...');
          } else if (toolList.includes('simulate_wakaf_qurban')) {
            setActiveToolStatus('Mensimulasikan imbal hasil Wakaf/Qurban NFT...');
          } else {
            setActiveToolStatus('Menyiapkan tautan modul IslamicityLink...');
          }
        } else if (eventName === 'meta') {
          const sources: GroundedSource[] = payload.sources || [];
          const actions: AssistantAction[] = payload.actions || [];
          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiMsgId
                ? {
                    ...m,
                    sources: sources.length > 0 ? sources : m.sources,
                    actions: actions.length > 0 ? actions : m.actions,
                  }
                : m
            )
          );
        } else if (eventName === 'error') {
          receivedError = payload.message || 'Terjadi kesalahan pada layanan AI Gemini.';
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';
        for (const frame of frames) {
          if (frame.trim()) processSseFrame(frame);
        }
      }

      if (buffer.trim()) {
        processSseFrame(buffer);
      }

      if (receivedError) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: receivedError!,
                  isError: true,
                }
              : m
          )
        );
      } else if (!accumulatedText.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: 'Permintaan diproses. Silakan pilih modul aksi di bawah atau ajukan pertanyaan lanjutan.',
                }
              : m
          )
        );
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId && !m.text.trim()
              ? { ...m, text: '*(Generasi respons dihentikan oleh pengguna)*' }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text:
                    err?.message ||
                    'Gagal terhubung ke server AI Assistant. Pastikan GEMINI_API_KEY aktif dan coba lagi.',
                  isError: true,
                }
              : m
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      setActiveToolStatus(null);
    }
  };

  if (!isAiDrawerOpen) return null;

  const activePersonaObj = PERSONAS.find((p) => p.id === persona) || PERSONAS[0];
  const currentPrompts = PERSONA_PROMPTS[persona];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-sm animate-in fade-in flex justify-end">
      <div className="w-full max-w-xl bg-white dark:bg-[#1A1D1A] h-full shadow-2xl flex flex-col border-l border-[#D8DFD8] dark:border-[#2D332D] animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[#2D332D] flex items-center justify-between bg-gradient-to-r from-[#1F3D22] via-[#1B351E] to-[#132615] text-[#E4E8E4]">
          <div className="flex items-center gap-2.5 min-w-0">
            <IslamicityLogo variant="emblem" size="sm" className="rounded-xl shadow-none shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm text-white truncate">
                  IslamicityLink Virtual Assistant
                </h3>
                <span className="px-1.5 py-0.5 rounded bg-[#4CAF50]/20 border border-[#4CAF50]/40 text-[#81C784] text-[9px] font-bold uppercase tracking-wide shrink-0">
                  Cerdas
                </span>
              </div>
              <p className="text-[11px] text-[#E4E8E4]/85 truncate">
                {activePersonaObj.shortDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={handleResetChat}
              title="Mulai Percakapan Baru"
              className="p-1.5 rounded-lg hover:bg-white/10 text-[#E4E8E4]/85 hover:text-white transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsAiDrawerOpen(false)}
              title="Tutup Assistant"
              className="p-1.5 rounded-lg hover:bg-white/10 text-[#E4E8E4] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Persona Switcher Bar */}
        <div className="px-3 py-2 bg-[#F4F6F4] dark:bg-[#141714] border-b border-[#D8DFD8] dark:border-[#2D332D] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {PERSONAS.map((p) => {
            const active = p.id === persona;
            return (
              <button
                key={p.id}
                onClick={() => setPersona(p.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all border ${
                  active
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32] shadow-sm'
                    : 'bg-white dark:bg-[#1E231E] text-[#5A665B] dark:text-[#A0A8A0] border-[#D8DFD8] dark:border-[#2D332D] hover:border-[#2E7D32]/50'
                }`}
              >
                {p.icon}
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Live Context & Web Grounding Bar */}
        <div className="px-4 py-2 bg-[#EEF3EE] dark:bg-[#242924] border-b border-[#D8DFD8] dark:border-[#2D332D] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-3 text-[#2E7D32] dark:text-[#81C784] font-semibold">
            <span className="inline-flex items-center gap-1">
              <Calculator className="w-3.5 h-3.5" />
              Nisab 85g: Rp {nisabMaalAmount.toLocaleString('id-ID')}
            </span>
            <span className="hidden sm:inline text-[#5A665B] dark:text-[#A0A8A0] font-normal">
              • {wakafQurbanNfts.length} NFT • {masjids.length} Masjid
            </span>
          </div>

          <button
            type="button"
            onClick={() => setEnableWebSearch((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
              enableWebSearch
                ? 'bg-[#2E7D32]/15 dark:bg-[#2E7D32]/25 text-[#2E7D32] dark:text-[#81C784] border-[#2E7D32]/40'
                : 'bg-white/70 dark:bg-[#1A1D1A] text-[#5A665B] dark:text-[#A0A8A0] border-[#D8DFD8] dark:border-[#2D332D]'
            }`}
            title="Aktifkan pencarian sumber aktual via Google Search"
          >
            <Globe className="w-3 h-3" />
            <span>Web Grounding: {enableWebSearch ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div key={msg.id} className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-white font-bold text-xs ${
                    isUser
                      ? 'bg-[#5A665B]'
                      : msg.isError
                      ? 'bg-amber-600'
                      : 'bg-[#2E7D32] shadow-sm'
                  }`}
                >
                  {isUser ? (
                    <User className="w-3.5 h-3.5" />
                  ) : msg.isError ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <Bot className="w-3.5 h-3.5" />
                  )}
                </div>

                <div className={`max-w-[86%] space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
                  <div
                    className={`rounded-2xl p-3.5 ${
                      isUser
                        ? 'bg-[#2E7D32] text-white rounded-tr-none'
                        : msg.isError
                        ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 rounded-tl-none border border-amber-300 dark:border-amber-800'
                        : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#141A14] dark:text-[#E4E8E4] rounded-tl-none border border-[#D8DFD8] dark:border-[#2D332D]'
                    }`}
                  >
                    {msg.text ? (
                      <MarkdownMessage content={msg.text} isUser={isUser} />
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-[#5A665B] dark:text-[#A0A8A0]">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#2E7D32] dark:text-[#4CAF50]" />
                        <span>{activeToolStatus || 'Menyusun jawaban syariah...'}</span>
                      </div>
                    )}

                    {/* Message Footer Controls */}
                    <div
                      className={`mt-2 pt-1.5 border-t flex items-center justify-between gap-3 text-[10px] ${
                        isUser
                          ? 'border-white/15 text-[#E4E8E4]/85'
                          : 'border-[#D8DFD8]/70 dark:border-[#2D332D] text-[#5A665B] dark:text-[#A0A8A0]'
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {!isUser && msg.text && !msg.isError && (
                        <div className="flex items-center gap-2">
                          {ttsSupported && (
                            <button
                              type="button"
                              onClick={() => handleToggleSpeak(msg)}
                              className="inline-flex items-center gap-1 hover:text-[#2E7D32] dark:hover:text-[#4CAF50] transition-colors"
                              title={speakingId === msg.id ? 'Hentikan suara' : 'Bacakan jawaban'}
                            >
                              {speakingId === msg.id ? (
                                <VolumeX className="w-3 h-3 text-red-500" />
                              ) : (
                                <Volume2 className="w-3 h-3" />
                              )}
                              <span>{speakingId === msg.id ? 'Stop' : 'Suara'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="inline-flex items-center gap-1 hover:text-[#2E7D32] dark:hover:text-[#4CAF50] transition-colors"
                            title="Salin jawaban"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-[#2E7D32] dark:text-[#4CAF50]" />
                                <span className="text-[#2E7D32] dark:text-[#4CAF50]">Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive Deep-Link Action Buttons returned by Tool Calls */}
                  {!isUser && msg.actions && msg.actions.length > 0 && (
                    <div className="space-y-1.5 w-full">
                      {msg.actions.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleNavigateAction(act.tabId)}
                          className="w-full text-left p-2.5 rounded-xl bg-white dark:bg-[#1E231E] border border-[#2E7D32]/35 hover:border-[#2E7D32] hover:bg-[#2E7D32]/5 transition-all flex items-center justify-between gap-2 group shadow-sm"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <div className="p-1.5 rounded-lg bg-[#2E7D32]/10 text-[#2E7D32] dark:text-[#4CAF50] shrink-0">
                              <Compass className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#1F3D22] dark:text-[#81C784] truncate">
                                {act.label}
                              </p>
                              {act.reason && (
                                <p className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] line-clamp-2">
                                  {act.reason}
                                </p>
                              )}
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Grounded Web Sources */}
                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div className="rounded-xl bg-[#F4F6F4] dark:bg-[#141714] border border-[#D8DFD8] dark:border-[#2D332D] p-2.5 space-y-1.5">
                      <p className="text-[10px] font-bold text-[#5A665B] dark:text-[#A0A8A0] uppercase tracking-wider flex items-center gap-1">
                        <Globe className="w-3 h-3 text-[#2E7D32] dark:text-[#4CAF50]" />
                        <span>Sumber Rujukan Terverifikasi:</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((src, sIdx) => (
                          <a
                            key={sIdx}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-[#1E231E] border border-[#D8DFD8] dark:border-[#2D332D] text-[10px] font-medium text-[#2E7D32] dark:text-[#81C784] hover:border-[#2E7D32] transition-colors max-w-[230px]"
                          >
                            <span className="truncate">{src.title || src.url}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isStreaming && activeToolStatus && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#2E7D32]/10 dark:bg-[#2E7D32]/20 border border-[#2E7D32]/30 text-[11px] font-semibold text-[#2E7D32] dark:text-[#81C784] w-fit">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>{activeToolStatus}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Dynamic Persona Quick Prompts */}
        <div className="px-3 py-2.5 border-t border-[#D8DFD8] dark:border-[#2D332D] bg-[#F4F6F4] dark:bg-[#121412]">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {currentPrompts.map((q, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isStreaming}
                onClick={() => handleSendMessage(q)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] text-[11px] text-[#141A14] dark:text-[#E4E8E4] hover:border-[#2E7D32] dark:hover:border-[#4CAF50] hover:text-[#2E7D32] dark:hover:text-[#4CAF50] whitespace-nowrap transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input Box */}
        <div className="p-3 border-t border-[#D8DFD8] dark:border-[#2D332D] bg-white dark:bg-[#1A1D1A]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            {speechSupported && (
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={isStreaming}
                title={isListening ? 'Hentikan dikte suara' : 'Tanya dengan suara (Mikrofon)'}
                className={`p-2.5 rounded-2xl border transition-colors shrink-0 ${
                  isListening
                    ? 'bg-red-600 text-white border-red-600 animate-pulse'
                    : 'bg-[#EEF3EE] dark:bg-[#242924] border-[#D8DFD8] dark:border-[#2D332D] text-[#5A665B] dark:text-[#A0A8A0] hover:text-[#2E7D32]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}

            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder={
                isListening
                  ? 'Mendengarkan suara Anda...'
                  : 'Tanyakan zakat, wakaf NFT, SDGs, atau jadwal kajian...'
              }
              className="flex-1 px-4 py-2.5 bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] rounded-2xl text-xs text-[#141A14] dark:text-[#E4E8E4] placeholder:text-[#5A665B] dark:placeholder:text-[#A0A8A0] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopGeneration}
                title="Hentikan jawaban"
                className="p-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-md transition-colors shrink-0"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputPrompt.trim()}
                className="p-2.5 rounded-2xl bg-[#2E7D32] hover:bg-[#256629] disabled:opacity-50 text-white shadow-md transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
          <p className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] text-center mt-2">
            Disajikan sebagai referensi edukatif berdasarkan kaidah fatwa DSN-MUI & Al-Qur&apos;an Sunnah.
          </p>
        </div>
      </div>
    </div>
  );
};
