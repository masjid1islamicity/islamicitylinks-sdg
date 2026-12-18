import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Repeat,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Play,
  Square
} from 'lucide-react';
import {
  KajianEvent,
  MasjidLocation,
  KajianAlarmRule,
  KajianAlarmLeadTime,
  KajianAlarmTone
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  KAJIAN_ALARM_TONE_OPTIONS,
  KAJIAN_LEAD_TIME_OPTIONS,
  buildGoogleCalendarUrl,
  buildKajianAlarmRule,
  buildOutlookCalendarUrl,
  downloadKajianIcsFile,
  extractHHMMFromTimeLabel,
  formatIndonesianDateTime,
  playKajianAlarmTone,
  resolveKajianStartDate
} from '../../utils/kajianCalendarAlarm';

interface KajianAlarmConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  masjid: MasjidLocation | null;
  kajian: KajianEvent | null;
}

export const KajianAlarmConfigModal: React.FC<KajianAlarmConfigModalProps> = ({
  isOpen,
  onClose,
  masjid,
  kajian,
}) => {
  const {
    kajianAlarms,
    upsertKajianAlarm,
    deleteKajianAlarm,
    markKajianCalendarSynced,
    browserNotificationPermission,
    requestNotificationPermission,
    testTriggerKajianAlarm,
    addNotification,
  } = useApp();

  const existingRule = masjid && kajian
    ? kajianAlarms.find(a => a.masjidId === masjid.id && a.kajianId === kajian.id)
    : undefined;

  const [customTimeHHMM, setCustomTimeHHMM] = useState<string>('18:30');
  const [leadMinutes, setLeadMinutes] = useState<KajianAlarmLeadTime>(15);
  const [tone, setTone] = useState<KajianAlarmTone>('GENTLE_CHIME');
  const [repeatWeekly, setRepeatWeekly] = useState<boolean>(true);
  const [browserPushEnabled, setBrowserPushEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isPreviewingTone, setIsPreviewingTone] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const stopPreviewRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!isOpen || !masjid || !kajian) return;

    if (existingRule) {
      setCustomTimeHHMM(existingRule.customTimeHHMM);
      setLeadMinutes(existingRule.leadMinutes);
      setTone(existingRule.tone);
      setRepeatWeekly(existingRule.repeatWeekly);
      setBrowserPushEnabled(existingRule.browserPushEnabled);
      setSoundEnabled(existingRule.soundEnabled);
      setIsActive(existingRule.isActive);
    } else {
      setCustomTimeHHMM(extractHHMMFromTimeLabel(kajian.time));
      setLeadMinutes(15);
      setTone('GENTLE_CHIME');
      setRepeatWeekly(true);
      setBrowserPushEnabled(true);
      setSoundEnabled(true);
      setIsActive(true);
    }
    setSyncFeedback(null);

    return () => {
      if (stopPreviewRef.current) {
        stopPreviewRef.current();
        stopPreviewRef.current = null;
      }
      setIsPreviewingTone(false);
    };
  }, [isOpen, masjid, kajian, existingRule]);

  if (!isOpen || !masjid || !kajian) return null;

  const resolvedStartDate = resolveKajianStartDate(kajian.date, kajian.time, customTimeHHMM);
  const calculatedTriggerDate = new Date(resolvedStartDate.getTime() - leadMinutes * 60000);

  const handleToggleTonePreview = () => {
    if (isPreviewingTone) {
      if (stopPreviewRef.current) {
        stopPreviewRef.current();
        stopPreviewRef.current = null;
      }
      setIsPreviewingTone(false);
    } else {
      const stop = playKajianAlarmTone(tone, 1);
      stopPreviewRef.current = stop;
      setIsPreviewingTone(true);
      window.setTimeout(() => {
        setIsPreviewingTone(false);
      }, 2600);
    }
  };

  const buildCurrentRule = (): KajianAlarmRule => {
    return buildKajianAlarmRule(masjid, kajian, {
      customTimeHHMM,
      resolvedStartIso: resolvedStartDate.toISOString(),
      leadMinutes,
      tone,
      repeatWeekly,
      browserPushEnabled,
      soundEnabled,
      isActive,
      calendarSynced: existingRule?.calendarSynced ?? false,
      syncedProvider: existingRule?.syncedProvider,
    });
  };

  const handleSaveAlarm = async () => {
    if (browserPushEnabled && browserNotificationPermission === 'default') {
      await requestNotificationPermission();
    }

    const rule = buildCurrentRule();
    upsertKajianAlarm(rule);

    addNotification({
      title: isActive ? 'Alarm Kajian Diaktifkan' : 'Pengaturan Alarm Disimpan',
      message: `${kajian.title} di ${masjid.name} (${leadMinutes} mnt sebelum ${customTimeHHMM} WIB).`,
      type: 'PRAYER_ALERT',
      linkTab: 'masjid-finder',
    });

    onClose();
  };

  const handleTestAlarmNow = () => {
    if (stopPreviewRef.current) {
      stopPreviewRef.current();
      stopPreviewRef.current = null;
    }
    const rule = buildCurrentRule();
    upsertKajianAlarm(rule);
    onClose();
    testTriggerKajianAlarm(rule);
  };

  const handleSyncGoogleCalendar = () => {
    const url = buildGoogleCalendarUrl({
      kajianTitle: kajian.title,
      speaker: kajian.speaker,
      topic: kajian.topic,
      masjidName: masjid.name,
      masjidAddress: masjid.address,
      startDate: resolvedStartDate,
      repeatWeekly,
      isLiveStreamed: kajian.isLiveStreamed,
    });
    markKajianCalendarSynced(masjid, kajian, 'GOOGLE_CALENDAR');
    setSyncFeedback('Tersinkron ke Google Calendar!');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSyncOutlookCalendar = () => {
    const url = buildOutlookCalendarUrl({
      kajianTitle: kajian.title,
      speaker: kajian.speaker,
      topic: kajian.topic,
      masjidName: masjid.name,
      masjidAddress: masjid.address,
      startDate: resolvedStartDate,
    });
    markKajianCalendarSynced(masjid, kajian, 'OUTLOOK');
    setSyncFeedback('Tersinkron ke Outlook Calendar!');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadIcs = () => {
    downloadKajianIcsFile(
      [
        {
          id: `${masjid.id}-${kajian.id}`,
          kajianTitle: kajian.title,
          speaker: kajian.speaker,
          topic: kajian.topic,
          masjidName: masjid.name,
          masjidAddress: masjid.address,
          lat: masjid.lat,
          lng: masjid.lng,
          startDate: resolvedStartDate,
          leadMinutes,
          repeatWeekly,
        },
      ],
      `kajian-${kajian.id}.ics`
    );
    markKajianCalendarSynced(masjid, kajian, 'ICS_FILE');
    setSyncFeedback('File kalender (.ics) beserta alarm VALARM berhasil diunduh!');
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white dark:bg-[#1A1D1A] border border-[#D8DFD8] dark:border-[#2D332D] rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden text-[#141A14] dark:text-[#E4E8E4] my-auto flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#D8DFD8] dark:border-[#2D332D] flex items-center justify-between bg-gradient-to-r from-[#2E7D32]/10 via-transparent to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#2E7D32] text-white flex items-center justify-center shadow-md shadow-[#2E7D32]/25">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#2E7D32] dark:text-[#4CAF50] block">
                Kalender & Pengingat Khusus Kajian
              </span>
              <h3 className="font-black text-sm sm:text-base text-[#141A14] dark:text-[#E4E8E4]">
                Atur Alarm & Sinkronisasi Kalender
              </h3>
            </div>
          </div>

          <button
            id="btn-close-kajian-alarm-modal"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] flex items-center justify-center text-[#5A665B] dark:text-[#A0A8A0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto text-xs">
          
          {/* Target Kajian Card */}
          <div className="p-4 rounded-2xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#2E7D32]/15 text-[#2E7D32] dark:text-[#4CAF50] text-[10px] font-extrabold flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>{masjid.name} ({masjid.distanceKm} km)</span>
              </span>
              <span className="text-[11px] font-bold text-[#5A665B] dark:text-[#A0A8A0]">
                📅 {kajian.date} • {kajian.time}
              </span>
            </div>
            <h4 className="font-extrabold text-sm text-[#141A14] dark:text-[#E4E8E4] leading-snug">
              {kajian.title}
            </h4>
            <p className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
              Pemateri: <strong className="text-[#141A14] dark:text-[#E4E8E4]">{kajian.speaker}</strong>
            </p>
          </div>

          {/* SECTION 1: External Calendar Synchronization */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-[#141A14] dark:text-[#E4E8E4] flex items-center gap-1.5">
                <CalendarPlus className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50]" />
                <span>Sinkronisasi ke Aplikasi Kalender</span>
              </span>
              {existingRule?.calendarSynced && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Tersinkron</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                id="btn-sync-google-calendar"
                type="button"
                onClick={handleSyncGoogleCalendar}
                className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-800/50 text-blue-800 dark:text-blue-300 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Google Calendar</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </button>

              <button
                id="btn-sync-download-ics"
                type="button"
                onClick={handleDownloadIcs}
                className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/50 text-[#2E7D32] dark:text-[#4CAF50] font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Apple / File .ICS</span>
              </button>

              <button
                id="btn-sync-outlook-calendar"
                type="button"
                onClick={handleSyncOutlookCalendar}
                className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/50 text-indigo-800 dark:text-indigo-300 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Outlook Web</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </button>
            </div>

            {syncFeedback && (
              <p className="text-[11px] font-bold text-[#2E7D32] dark:text-[#4CAF50] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{syncFeedback}</span>
              </p>
            )}
          </div>

          {/* SECTION 2: Custom Alarm Configuration */}
          <div className="space-y-3.5 pt-3 border-t border-[#D8DFD8] dark:border-[#2D332D]">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-[#141A14] dark:text-[#E4E8E4] flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-amber-500" />
                <span>Pengaturan Alarm Pengingat Khusus</span>
              </span>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#2E7D32] focus:ring-[#2E7D32]"
                />
                <span className="font-bold text-[11px] text-[#2E7D32] dark:text-[#4CAF50]">
                  {isActive ? 'Alarm Aktif' : 'Nonaktif'}
                </span>
              </label>
            </div>

            {/* Time & Lead Time Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                  Jam Mulai Kajian (WIB):
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#2E7D32]" />
                  <input
                    id="input-kajian-alarm-time"
                    type="time"
                    value={customTimeHHMM}
                    onChange={(e) => setCustomTimeHHMM(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] font-bold text-[#141A14] dark:text-[#E4E8E4]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-[11px] text-[#5A665B] dark:text-[#A0A8A0] block">
                  Waktu Pengingat Sebelum Acara:
                </label>
                <select
                  id="select-kajian-lead-minutes"
                  value={leadMinutes}
                  onChange={(e) => setLeadMinutes(Number(e.target.value) as KajianAlarmLeadTime)}
                  className="w-full px-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] font-bold text-[#141A14] dark:text-[#E4E8E4]"
                >
                  {KAJIAN_LEAD_TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Calculated Trigger Preview Box */}
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300 block">
                  Jadwal Bunyi Alarm Berikutnya:
                </span>
                <span className="font-extrabold text-xs text-[#141A14] dark:text-[#E4E8E4]">
                  ⏰ {formatIndonesianDateTime(calculatedTriggerDate)} WIB
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-white text-[10px] font-black shrink-0">
                -{leadMinutes} Menit
              </span>
            </div>

            {/* Alarm Tone Selection + Live Audio Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
                  Pilihan Nada Alarm Syar'i:
                </label>
                <button
                  type="button"
                  onClick={handleToggleTonePreview}
                  className="px-2.5 py-1 rounded-xl bg-[#2E7D32]/10 hover:bg-[#2E7D32]/20 text-[#2E7D32] dark:text-[#4CAF50] font-bold text-[11px] flex items-center gap-1 transition-all"
                >
                  {isPreviewingTone ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                  <span>{isPreviewingTone ? 'Hentikan' : 'Dengarkan Nada'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {KAJIAN_ALARM_TONE_OPTIONS.map((tOpt) => (
                  <button
                    key={tOpt.id}
                    type="button"
                    onClick={() => setTone(tOpt.id)}
                    className={`p-2.5 rounded-2xl border text-left transition-all ${
                      tone === tOpt.id
                        ? 'bg-[#2E7D32]/10 border-[#2E7D32] ring-1 ring-[#2E7D32]'
                        : 'bg-[#EEF3EE] dark:bg-[#242924] border-[#D8DFD8] dark:border-[#2D332D] hover:border-[#2E7D32]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-[11px] text-[#141A14] dark:text-[#E4E8E4]">
                        {tOpt.label}
                      </span>
                      {tone === tOpt.id && <Volume2 className="w-3.5 h-3.5 text-[#2E7D32] dark:text-[#4CAF50]" />}
                    </div>
                    <p className="text-[10px] text-[#5A665B] dark:text-[#A0A8A0] mt-0.5 line-clamp-1">
                      {tOpt.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles: Repeat Weekly, Sound, Browser Push */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={repeatWeekly}
                  onChange={(e) => setRepeatWeekly(e.target.checked)}
                  className="rounded text-[#2E7D32] w-4 h-4"
                />
                <div className="leading-tight">
                  <span className="font-bold text-[11px] flex items-center gap-1">
                    <Repeat className="w-3 h-3 text-[#2E7D32]" /> Rutin Pekanan
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="rounded text-[#2E7D32] w-4 h-4"
                />
                <div className="leading-tight">
                  <span className="font-bold text-[11px] flex items-center gap-1">
                    {soundEnabled ? <Volume2 className="w-3 h-3 text-[#2E7D32]" /> : <VolumeX className="w-3 h-3" />} Suara Alarm
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={browserPushEnabled}
                  onChange={(e) => setBrowserPushEnabled(e.target.checked)}
                  className="rounded text-[#2E7D32] w-4 h-4"
                />
                <div className="leading-tight">
                  <span className="font-bold text-[11px] flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#2E7D32]" /> Notifikasi Push
                  </span>
                </div>
              </label>
            </div>

            {browserNotificationPermission !== 'granted' && browserPushEnabled && (
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-blue-900 dark:text-blue-200">
                  Izinkan notifikasi browser agar pengingat tetap muncul saat tab diminimalkan.
                </span>
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] shrink-0"
                >
                  Izinkan
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-[#D8DFD8] dark:border-[#2D332D] bg-[#EEF3EE]/60 dark:bg-[#151815] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              id="btn-test-kajian-alarm-now"
              type="button"
              onClick={handleTestAlarmNow}
              className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-extrabold text-[11px] flex items-center gap-1.5 border border-amber-500/30 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Uji Alarm Sekarang</span>
            </button>

            {existingRule && (
              <button
                type="button"
                onClick={() => {
                  deleteKajianAlarm(existingRule.id);
                  onClose();
                }}
                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
                title="Hapus Pengingat"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            id="btn-save-kajian-alarm"
            type="button"
            onClick={handleSaveAlarm}
            className="px-5 py-2.5 rounded-2xl bg-[#2E7D32] hover:bg-[#256629] text-white font-extrabold text-xs shadow-lg shadow-[#2E7D32]/25 flex items-center gap-1.5 transition-all hover:scale-[1.02]"
          >
            <BellRing className="w-4 h-4" />
            <span>Simpan Pengingat Alarm</span>
          </button>
        </div>

      </div>
    </div>
  );
};
