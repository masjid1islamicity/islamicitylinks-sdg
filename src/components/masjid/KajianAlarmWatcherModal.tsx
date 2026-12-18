import React, { useEffect, useRef } from 'react';
import {
  BellRing,
  MapPin,
  Clock,
  Navigation,
  Volume2,
  X,
  AlarmClockOff,
  TimerReset,
  User,
  Calendar
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { playKajianAlarmTone } from '../../utils/kajianCalendarAlarm';

export const KajianAlarmWatcherModal: React.FC = () => {
  const {
    activeRingingAlarm,
    dismissRingingAlarm,
    snoozeRingingAlarm,
    setActiveTab,
  } = useApp();

  const stopSoundRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!activeRingingAlarm) {
      if (stopSoundRef.current) {
        stopSoundRef.current();
        stopSoundRef.current = null;
      }
      return;
    }

    if (activeRingingAlarm.soundEnabled) {
      const stop = playKajianAlarmTone(activeRingingAlarm.tone, 4);
      stopSoundRef.current = stop;
    }

    return () => {
      if (stopSoundRef.current) {
        stopSoundRef.current();
        stopSoundRef.current = null;
      }
    };
  }, [activeRingingAlarm]);

  if (!activeRingingAlarm) return null;

  const handleDismiss = () => {
    if (stopSoundRef.current) {
      stopSoundRef.current();
      stopSoundRef.current = null;
    }
    dismissRingingAlarm();
  };

  const handleSnooze = (mins: number) => {
    if (stopSoundRef.current) {
      stopSoundRef.current();
      stopSoundRef.current = null;
    }
    snoozeRingingAlarm(mins);
  };

  const handleOpenMasjidFinder = () => {
    handleDismiss();
    setActiveTab('masjid-finder');
  };

  return (
    <div
      id="kajian-alarm-ringing-modal"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="bg-white dark:bg-[#1A1D1A] border-2 border-[#4CAF50] rounded-3xl max-w-md w-full shadow-2xl overflow-hidden text-[#141A14] dark:text-[#E4E8E4]">
        
        {/* Animated Emerald Header */}
        <div className="bg-gradient-to-br from-[#1F3D22] via-[#2E7D32] to-[#172E19] p-6 text-white text-center relative">
          <button
            onClick={handleDismiss}
            aria-label="Tutup alarm"
            className="absolute top-3 right-3 p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/30 animate-bounce">
            <BellRing className="w-8 h-8" />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <Volume2 className="w-3 h-3 animate-pulse" />
            <span>Pengingat Alarm Kajian Masjid</span>
          </span>

          <h3 className="text-lg font-black leading-snug">
            {activeRingingAlarm.kajianTitle}
          </h3>
        </div>

        {/* Details Body */}
        <div className="p-5 sm:p-6 space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#EEF3EE] dark:bg-[#242924] border border-[#D8DFD8] dark:border-[#2D332D] space-y-2.5">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50] shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-sm text-[#141A14] dark:text-[#E4E8E4]">
                  {activeRingingAlarm.masjidName}
                </p>
                <p className="text-[11px] text-[#5A665B] dark:text-[#A0A8A0]">
                  {activeRingingAlarm.masjidAddress}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-2 border-t border-[#D8DFD8] dark:border-[#2D332D]">
              <User className="w-4 h-4 text-[#2E7D32] dark:text-[#4CAF50] shrink-0" />
              <span className="font-semibold text-[#141A14] dark:text-[#E4E8E4]">
                Pemateri: <strong>{activeRingingAlarm.speaker}</strong>
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D8DFD8] dark:border-[#2D332D]">
              <div className="flex items-center gap-1.5 text-[#2E7D32] dark:text-[#4CAF50] font-bold">
                <Calendar className="w-3.5 h-3.5" />
                <span>{activeRingingAlarm.dateLabel}</span>
              </div>
              <div className="flex items-center gap-1.5 font-extrabold text-[#141A14] dark:text-[#E4E8E4]">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>{activeRingingAlarm.timeLabel}</span>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-[#5A665B] dark:text-[#A0A8A0] italic">
            “Barangsiapa menempuh jalan untuk mencari ilmu, maka Allah mudahkan baginya jalan menuju surga.” (HR. Muslim)
          </p>

          {/* Action Buttons */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-snooze-kajian-alarm"
                onClick={() => handleSnooze(10)}
                className="py-2.5 px-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
              >
                <TimerReset className="w-4 h-4" />
                <span>Tunda 10 Menit</span>
              </button>

              <button
                id="btn-dismiss-kajian-alarm"
                onClick={handleDismiss}
                className="py-2.5 px-3 rounded-2xl bg-[#2E7D32] hover:bg-[#256629] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all"
              >
                <AlarmClockOff className="w-4 h-4" />
                <span>Matikan Alarm</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${activeRingingAlarm.masjidLat},${activeRingingAlarm.masjidLng}`}
                target="_blank"
                rel="noreferrer"
                onClick={handleDismiss}
                className="py-2 px-3 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-[#141A14] dark:text-[#E4E8E4] font-bold text-[11px] flex items-center justify-center gap-1.5 border border-[#D8DFD8] dark:border-[#2D332D]"
              >
                <Navigation className="w-3.5 h-3.5 text-[#2E7D32]" />
                <span>Rute GPS Maps</span>
              </a>

              <button
                onClick={handleOpenMasjidFinder}
                className="py-2 px-3 rounded-xl bg-[#EEF3EE] dark:bg-[#242924] hover:bg-[#D8DFD8] dark:hover:bg-[#2D332D] text-[#141A14] dark:text-[#E4E8E4] font-bold text-[11px] flex items-center justify-center gap-1.5 border border-[#D8DFD8] dark:border-[#2D332D]"
              >
                <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" />
                <span>Lihat Detail Masjid</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
