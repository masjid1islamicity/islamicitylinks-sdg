import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Navigation,
  Radio,
  Repeat,
  Settings2,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  Volume2
} from 'lucide-react';
import { KajianEvent, MasjidLocation, KajianAlarmRule } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  KAJIAN_ALARM_TONE_OPTIONS,
  buildGoogleCalendarUrl,
  buildKajianAlarmRule,
  downloadKajianIcsFile,
  formatIndonesianDateTime,
  getAlarmTriggerDate,
  resolveKajianStartDate
} from '../../utils/kajianCalendarAlarm';

interface KajianCalendarAlarmPanelProps {
  masjids: MasjidLocation[];
  onOpenAlarmConfig: (masjid: MasjidLocation, kajian: KajianEvent) => void;
  onSelectMasjidOnMap: (masjid: MasjidLocation) => void;
}

interface AggregatedKajianItem {
  masjid: MasjidLocation;
  kajian: KajianEvent;
  resolvedStart: Date;
  alarmRule?: KajianAlarmRule;
}

export const KajianCalendarAlarmPanel: React.FC<KajianCalendarAlarmPanelProps> = ({
  masjids,
  onOpenAlarmConfig,
  onSelectMasjidOnMap,
}) => {
  const {
    kajianAlarms,
    upsertKajianAlarm,
    toggleKajianAlarm,
    markKajianCalendarSynced,
    rsvpKajian,
    testTriggerKajianAlarm,
    browserNotificationPermission,
    requestNotificationPermission,
    addNotification,
  } = useApp();

  const [radiusFilter, setRadiusFilter] = useState<number>(0); // 0 = semua, 5 = <=5km, 10 = <=10km
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ALARM_ACTIVE' | 'CALENDAR_SYNCED'>('ALL');
  const [selectedDayKey, setSelectedDayKey] = useState<string>('ALL');

  // Aggregate all kajian from masjids sorted by closest distance then start time
  const aggregatedKajians = useMemo<AggregatedKajianItem[]>(() => {
    const items: AggregatedKajianItem[] = [];

    masjids.forEach((m) => {
      (m.kajianSchedule || []).forEach((k) => {
        const alarmRule = kajianAlarms.find(
          (a) => a.masjidId === m.id && a.kajianId === k.id
        );
        const resolvedStart = alarmRule
          ? new Date(alarmRule.resolvedStartIso)
          : resolveKajianStartDate(k.date, k.time);

        items.push({
          masjid: m,
          kajian: k,
          resolvedStart,
          alarmRule,
        });
      });
    });

    return items.sort((a, b) => {
      // Closest mosque priority, then earliest upcoming kajian
      const distDiff = (a.masjid.distanceKm || 0) - (b.masjid.distanceKm || 0);
      if (Math.abs(distDiff) > 0.5) return distDiff;
      return a.resolvedStart.getTime() - b.resolvedStart.getTime();
    });
  }, [masjids, kajianAlarms]);

  // 7-day mini calendar strip derived from today + next 6 days
  const weekDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() + idx);
      const key = d.toISOString().split('T')[0];
      const count = aggregatedKajians.filter(
        (item) => item.resolvedStart.toISOString().split('T')[0] === key
      ).length;
      const activeAlarmCount = aggregatedKajians.filter(
        (item) =>
          item.resolvedStart.toISOString().split('T')[0] === key &&
          item.alarmRule?.isActive
      ).length;

      return {
        key,
        dayShort: d.toLocaleDateString('id-ID', { weekday: 'short' }),
        dateNum: d.getDate(),
        monthShort: d.toLocaleDateString('id-ID', { month: 'short' }),
        isToday: idx === 0,
        count,
        activeAlarmCount,
      };
    });
  }, [aggregatedKajians]);

  const filteredKajians = useMemo(() => {
    return aggregatedKajians.filter((item) => {
      if (radiusFilter > 0 && (item.masjid.distanceKm || 0) > radiusFilter) {
        return false;
      }
      if (statusFilter === 'ALARM_ACTIVE' && !item.alarmRule?.isActive) {
        return false;
      }
      if (statusFilter === 'CALENDAR_SYNCED' && !item.alarmRule?.calendarSynced) {
        return false;
      }
      if (
        selectedDayKey !== 'ALL' &&
        item.resolvedStart.toISOString().split('T')[0] !== selectedDayKey
      ) {
        return false;
      }
      return true;
    });
  }, [aggregatedKajians, radiusFilter, statusFilter, selectedDayKey]);

  const activeAlarmsCount = kajianAlarms.filter((a) => a.isActive).length;
  const syncedCalendarCount = kajianAlarms.filter((a) => a.calendarSynced).length;

  const handleQuickToggleAlarm = (item: AggregatedKajianItem) => {
    if (item.alarmRule) {
      toggleKajianAlarm(item.alarmRule.id);
    } else {
      const rule = buildKajianAlarmRule(item.masjid, item.kajian);
      upsertKajianAlarm(rule);
      addNotification({
        title: 'Alarm Kajian Diaktifkan',
        message: `Pengingat 15 menit sebelum "${item.kajian.title}" di ${item.masjid.name} telah aktif.`,
        type: 'PRAYER_ALERT',
        linkTab: 'masjid-finder',
      });
    }
  };

  const handleQuickGoogleSync = (item: AggregatedKajianItem) => {
    const url = buildGoogleCalendarUrl({
      kajianTitle: item.kajian.title,
      speaker: item.kajian.speaker,
      topic: item.kajian.topic,
      masjidName: item.masjid.name,
      masjidAddress: item.masjid.address,
      startDate: item.resolvedStart,
      repeatWeekly: item.alarmRule?.repeatWeekly ?? true,
      isLiveStreamed: item.kajian.isLiveStreamed,
    });
    markKajianCalendarSynced(item.masjid, item.kajian, 'GOOGLE_CALENDAR');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleBatchExportIcs = () => {
    const targetList = filteredKajians.length > 0 ? filteredKajians : aggregatedKajians;
    if (targetList.length === 0) return;

    downloadKajianIcsFile(
      targetList.map((item) => ({
        id: `${item.masjid.id}-${item.kajian.id}`,
        kajianTitle: item.kajian.title,
        speaker: item.kajian.speaker,
        topic: item.kajian.topic,
        masjidName: item.masjid.name,
        masjidAddress: item.masjid.address,
        lat: item.masjid.lat,
        lng: item.masjid.lng,
        startDate: item.resolvedStart,
        leadMinutes: item.alarmRule?.leadMinutes ?? 15,
        repeatWeekly: item.alarmRule?.repeatWeekly ?? true,
      })),
      'jadwal-kajian-masjid-terdekat.ics'
    );

    targetList.forEach((item) => {
      markKajianCalendarSynced(item.masjid, item.kajian, 'ICS_FILE');
    });
  };

  return (
    <div id="kajian-calendar-alarm-panel" className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top Overview Card */}
      <div className="bg-white dark:bg-[#1A1D1A] rounded-3xl p-5 sm:p-6 border border-[#D8DFD8] dark:border-[#2D332D] shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#2E7D32]/15 text-[#2E7D32] dark:text-[#4CAF50] text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <BellRing className="w-3 h-3" />
                <span>Sinkronisasi Kalender & Alarm Majelis</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                {activeAlarmsCount} Alarm Aktif • {syncedCalendarCount} Tersinkron Kalender
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-black text-[#141A14] dark:text-[#E4E8E4]">
              Jadwal Kajian Masjid Terdekat & Pengingat Alarm
            </h2>
            <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0] max-w-2xl">
              Diurutkan otomatis berdasarkan jarak GPS masjid terdekat. Sinkronkan agenda kajian ke Google Calendar / Apple / Outlook (.ics) atau aktifkan alarm pengingat khusus dengan nada pilihan.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {browserNotificationPermission !== 'granted' && (
              <button
                id="btn-request-kajian-notif-perm"
                onClick={requestNotificationPermission}
                className="px-3.5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Aktifkan Push Browser</span>
              </button>
            )}

            <button
              id="btn-batch-export-kajian-ics"
              onClick={handleBatchExportIcs}
              className="px-4 py-2.5 rounded-2xl bg-[#2E7D32] hover:bg-[#256629] text-white font-extrabold text-xs flex items-center gap-2 shadow-md shadow-[#2E7D32]/25 transition-all hover:scale-[1.02]"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Semua ke Kalender (.ICS)</span>
            </button>
          </div>
        </div>

        {/* 7-Day Mini Calendar Strip */}
        <div className="space-y-2 pt-2 border-t border-[#D8DFD8] dark:border-[#2D332D]">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-extrabold text-[#141A14] dark:text-[#E4E8E4] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#2E7D32]" />
              <span>Kalender Mingguan Kajian Terdekat:</span>
            </span>
            {selectedDayKey !== 'ALL' && (
              <button
                onClick={() => setSelectedDayKey('ALL')}
                className="text-[#2E7D32] dark:text-[#4CAF50] font-bold hover:underline"
              >
                Tampilkan Semua Hari
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            <button
              onClick={() => setSelectedDayKey('ALL')}
              className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center ${
                selectedDayKey === 'ALL'
                  ? 'bg-[#2E7D32] text-white border-[#2E7D32] shadow-sm'
                  : 'bg-[#EEF3EE] dark:bg-[#242924] border-[#D8DFD8] dark:border-[#2D332D] text-[#5A665B] dark:text-[#A0A8A0] hover:border-[#2E7D32]/50'
              }`}
            >
              <span className="text-[10px] font-bold uppercase">Semua</span>
              <span className="text-sm font-black mt-0.5">{aggregatedKajians.length}</span>
              <span className="text-[9px] opacity-80">Agenda</span>
            </button>

            {weekDays.map((day) => {
              const isSelected = selectedDayKey === day.key;
              return (
                <button
                  key={day.key}
                  onClick={() => setSelectedDayKey(isSelected ? 'ALL' : day.key)}
                  className={`p-2 rounded-2xl border text-center transition-all relative flex flex-col items-center justify-center ${
                    isSelected
                      ? 'bg-[#2E7D32] text-white border-[#2E7D32] shadow-sm'
                      : 'bg-[#EEF3EE] dark:bg-[#242924] border-[#D8DFD8] dark:border-[#2D332D] text-[#141A14] dark:text-[#E4E8E4] hover:border-[#2E7D32]/50'
                  }`}
                >
                  <span className={`text-[10px] font-bold uppercase ${isSelected ? 'text-white/90' : 'text-[#5A665B] dark:text-[#A0A8A0]'}`}>
                    {day.isToday ? 'Hari Ini' : day.dayShort}
                  </span>
                  <span className="text-sm font-black leading-tight mt-0.5">
                    {day.dateNum}
                  </span>
                  <div className="flex items-center gap-1 mt-1">
                    {day.count > 0 ? (
                      <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${
                        isSelected
                          ? 'bg-white/25 text-white'
                          : 'bg-[#2E7D32]/15 text-[#2E7D32] dark:text-[#4CAF50]'
                      }`}>
                        {day.count} kajian
                      </span>
                    ) : (
                      <span className="text-[9px] opacity-40">-</span>
                    )}
                  </div>
                  {day.activeAlarmCount > 0 && (
                    <span
                      title={`${day.activeAlarmCount} alarm aktif`}
                      className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D8DFD8] dark:border-[#2D332D]">
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'ALL', label: `Semua Kajian (${aggregatedKajians.length})` },
              { id: 'ALARM_ACTIVE', label: `🔔 Alarm Aktif (${activeAlarmsCount})` },
              { id: 'CALENDAR_SYNCED', label: `📅 Tersinkron (${syncedCalendarCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  statusFilter === tab.id
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32] shadow-sm'
                    : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#5A665B] dark:text-[#A0A8A0] border-[#D8DFD8] dark:border-[#2D332D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={radiusFilter}
              onChange={(e) => setRadiusFilter(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] text-xs font-bold text-[#141A14] dark:text-[#E4E8E4]"
            >
              <option value={0}>Radius: Semua Masjid Terdekat</option>
              <option value={3}>Maksimal 3 km</option>
              <option value={5}>Maksimal 5 km</option>
              <option value={10}>Maksimal 10 km</option>
            </select>
          </div>
        </div>
      </div>

      {/* Nearby Kajian Cards List */}
      {filteredKajians.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#1A1D1A] rounded-3xl border border-dashed border-[#D8DFD8] dark:border-[#2D332D] space-y-3">
          <Calendar className="w-10 h-10 text-[#5A665B] mx-auto opacity-50" />
          <div className="space-y-1">
            <h4 className="font-extrabold text-sm text-[#141A14] dark:text-[#E4E8E4]">
              Tidak Ada Jadwal Kajian pada Filter Ini
            </h4>
            <p className="text-xs text-[#5A665B] dark:text-[#A0A8A0]">
              Coba pilih "Semua Hari" atau perluas radius masjid terdekat.
            </p>
          </div>
          <button
            onClick={() => {
              setSelectedDayKey('ALL');
              setStatusFilter('ALL');
              setRadiusFilter(0);
            }}
            className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white font-bold text-xs"
          >
            Reset Filter Kajian
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredKajians.map((item) => {
            const { masjid, kajian, resolvedStart, alarmRule } = item;
            const isAlarmActive = Boolean(alarmRule?.isActive);
            const isSynced = Boolean(alarmRule?.calendarSynced);
            const toneLabel = alarmRule
              ? KAJIAN_ALARM_TONE_OPTIONS.find((t) => t.id === alarmRule.tone)?.label
              : null;

            return (
              <div
                key={`${masjid.id}-${kajian.id}`}
                id={`kajian-card-${masjid.id}-${kajian.id}`}
                className={`bg-white dark:bg-[#1A1D1A] rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
                  isAlarmActive
                    ? 'border-[#2E7D32] ring-1 ring-[#2E7D32]/20 shadow-md'
                    : 'border-[#D8DFD8] dark:border-[#2D332D] shadow-sm hover:border-[#2E7D32]/50'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Distance, Date, Status Badges */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#2E7D32] text-white text-[10px] font-black flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{masjid.distanceKm} km</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3EE] dark:bg-[#242924] text-[#2E7D32] dark:text-[#4CAF50] text-[10px] font-bold border border-[#D8DFD8] dark:border-[#2D332D]">
                        📅 {kajian.date} • {kajian.time}
                      </span>
                      {kajian.isLiveStreamed && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold flex items-center gap-1">
                          <Radio className="w-3 h-3" /> Live
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isSynced && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold flex items-center gap-1">
                          <CalendarCheck2 className="w-3 h-3" />
                          <span>Kalender OK</span>
                        </span>
                      )}
                      {isAlarmActive && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold flex items-center gap-1">
                          <BellRing className="w-3 h-3 animate-pulse" />
                          <span>-{alarmRule?.leadMinutes}m</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Mosque */}
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-[#141A14] dark:text-[#E4E8E4] leading-snug">
                      {kajian.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-[#5A665B] dark:text-[#A0A8A0] flex-wrap">
                      <button
                        onClick={() => onSelectMasjidOnMap(masjid)}
                        className="font-bold text-[#2E7D32] dark:text-[#4CAF50] hover:underline flex items-center gap-1"
                      >
                        <span>🕌 {masjid.name}</span>
                      </button>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>{kajian.speaker}</span>
                      </span>
                    </div>
                  </div>

                  {/* Active Alarm Summary Pill if configured */}
                  {alarmRule && isAlarmActive && (
                    <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 text-[11px]">
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Alarm: {formatIndonesianDateTime(getAlarmTriggerDate(alarmRule))} WIB</span>
                        </span>
                        <span className="text-[10px] text-amber-800/80 dark:text-amber-300/80 flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Volume2 className="w-3 h-3" /> {toneLabel}
                          </span>
                          {alarmRule.repeatWeekly && (
                            <span className="flex items-center gap-0.5 font-bold">
                              <Repeat className="w-3 h-3" /> Pekanan
                            </span>
                          )}
                        </span>
                      </div>

                      <button
                        onClick={() => testTriggerKajianAlarm(alarmRule)}
                        className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] flex items-center gap-1 shrink-0"
                        title="Uji Bunyi Alarm"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Uji</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-3 border-t border-[#D8DFD8] dark:border-[#2D332D] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Quick Toggle Alarm */}
                    <button
                      id={`btn-quick-alarm-${masjid.id}-${kajian.id}`}
                      onClick={() => handleQuickToggleAlarm(item)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 transition-all ${
                        isAlarmActive
                          ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm'
                          : 'bg-[#2E7D32] hover:bg-[#256629] text-white shadow-sm'
                      }`}
                    >
                      {isAlarmActive ? (
                        <>
                          <BellOff className="w-3.5 h-3.5" />
                          <span>Matikan Alarm</span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-3.5 h-3.5" />
                          <span>Aktifkan Alarm</span>
                        </>
                      )}
                    </button>

                    {/* Detailed Config Modal Trigger */}
                    <button
                      id={`btn-config-alarm-${masjid.id}-${kajian.id}`}
                      onClick={() => onOpenAlarmConfig(masjid, kajian)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-[#141A14] dark:text-[#E4E8E4] font-bold text-[11px] flex items-center gap-1 border border-[#D8DFD8] dark:border-[#2D332D]"
                      title="Sesuaikan jam, nada, dan kalender"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-[#2E7D32]" />
                      <span>Atur</span>
                    </button>

                    {/* 1-Click Google Calendar Sync */}
                    <button
                      id={`btn-gcal-sync-${masjid.id}-${kajian.id}`}
                      onClick={() => handleQuickGoogleSync(item)}
                      className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold text-[11px] flex items-center gap-1 border border-blue-200 dark:border-blue-800/50"
                      title="Sinkronkan langsung ke Google Calendar"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Google Cal</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                    </button>

                    {/* 1-Click .ICS Download */}
                    <button
                      onClick={() => {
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
                              startDate: resolvedStart,
                              leadMinutes: alarmRule?.leadMinutes ?? 15,
                              repeatWeekly: alarmRule?.repeatWeekly ?? true,
                            },
                          ],
                          `kajian-${kajian.id}.ics`
                        );
                        markKajianCalendarSynced(masjid, kajian, 'ICS_FILE');
                      }}
                      className="p-1.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-[#2E7D32] dark:text-[#4CAF50] border border-[#D8DFD8] dark:border-[#2D332D]"
                      title="Unduh File Kalender (.ics)"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* RSVP & GPS */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => rsvpKajian(masjid.id, kajian.id)}
                      className={`px-2.5 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1 transition-all ${
                        kajian.userRsvp
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#EEF3EE] dark:bg-[#242924] text-[#5A665B] dark:text-[#A0A8A0] hover:text-[#2E7D32]'
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      <span>{kajian.userRsvp ? 'Hadir ✓' : `${kajian.rsvpCount}`}</span>
                    </button>

                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${masjid.lat},${masjid.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] text-[#2E7D32] border border-[#D8DFD8] dark:border-[#2D332D]"
                      title="Rute GPS Masjid"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
