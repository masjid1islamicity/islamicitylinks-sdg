import {
  KajianEvent,
  MasjidLocation,
  KajianAlarmRule,
  KajianAlarmTone,
  KajianAlarmLeadTime
} from '../types';

const KAJIAN_ALARMS_STORAGE_KEY = 'islamicity_kajian_alarms_v1';

/**
 * Extracts HH:MM string from Indonesian kajian time descriptions like "Ba'da Maghrib (18:30 WIB)"
 */
export function extractHHMMFromTimeLabel(timeLabel: string): string {
  const match = timeLabel.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    const h = Math.min(23, Math.max(0, parseInt(match[1], 10)));
    const m = Math.min(59, Math.max(0, parseInt(match[2], 10)));
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  const lower = timeLabel.toLowerCase();
  if (lower.includes('subuh')) return '05:15';
  if (lower.includes('pagi') || lower.includes('dhuha')) return '08:30';
  if (lower.includes('dzuhur') || lower.includes('siang')) return '12:30';
  if (lower.includes('ashar') || lower.includes('sore')) return '16:00';
  if (lower.includes('maghrib')) return '18:30';
  if (lower.includes('isya') || lower.includes('malam')) return '19:45';
  return '18:30';
}

const INDONESIAN_DAY_MAP: Record<string, number> = {
  ahad: 0,
  minggu: 0,
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  "jum'at": 5,
  sabtu: 6,
};

/**
 * Resolves a kajian dateLabel + timeLabel (+ optional customTimeHHMM) into an upcoming Date object
 */
export function resolveKajianStartDate(
  dateLabel: string,
  timeLabel: string,
  customTimeHHMM?: string,
  referenceDate: Date = new Date()
): Date {
  const hhmm = customTimeHHMM || extractHHMMFromTimeLabel(timeLabel);
  const [hours, minutes] = hhmm.split(':').map(Number);

  const base = new Date(referenceDate);
  base.setSeconds(0, 0);

  const lowerDate = (dateLabel || '').toLowerCase().trim();

  // Check explicit YYYY-MM-DD
  const isoMatch = lowerDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const explicit = new Date(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10) - 1,
      parseInt(isoMatch[3], 10),
      hours,
      minutes,
      0,
      0
    );
    return explicit;
  }

  // "Hari Ini"
  if (lowerDate.includes('hari ini')) {
    const target = new Date(base);
    target.setHours(hours, minutes, 0, 0);
    // If today's time already passed more than 2 hours ago, keep today if user wants or push? Keep today for accurate "Hari Ini" display
    return target;
  }

  // "Besok" (but check if specific weekday like "Sabtu Besok")
  let matchedDayIndex: number | null = null;
  for (const [dayName, dayIdx] of Object.entries(INDONESIAN_DAY_MAP)) {
    if (lowerDate.includes(dayName)) {
      matchedDayIndex = dayIdx;
      break;
    }
  }

  if (matchedDayIndex !== null) {
    const currentDay = base.getDay();
    let daysAhead = (matchedDayIndex - currentDay + 7) % 7;
    if (daysAhead === 0) {
      const testToday = new Date(base);
      testToday.setHours(hours, minutes, 0, 0);
      if (testToday.getTime() < referenceDate.getTime()) {
        daysAhead = 7;
      }
    }
    const target = new Date(base);
    target.setDate(target.getDate() + daysAhead);
    target.setHours(hours, minutes, 0, 0);
    return target;
  }

  if (lowerDate.includes('besok')) {
    const target = new Date(base);
    target.setDate(target.getDate() + 1);
    target.setHours(hours, minutes, 0, 0);
    return target;
  }

  // Fallback: today or tomorrow at the extracted time
  const target = new Date(base);
  target.setHours(hours, minutes, 0, 0);
  if (target.getTime() < referenceDate.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

/**
 * Formats a Date into UTC/Local iCalendar timestamp YYYYMMDDTHHMMSS
 */
function formatLocalIcsDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}`;
}

function escapeIcsText(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Build Google Calendar Deep Link URL for a Kajian event
 */
export function buildGoogleCalendarUrl(params: {
  kajianTitle: string;
  speaker: string;
  topic?: string;
  masjidName: string;
  masjidAddress: string;
  startDate: Date;
  durationMinutes?: number;
  repeatWeekly?: boolean;
  isLiveStreamed?: boolean;
}): string {
  const duration = params.durationMinutes ?? 90;
  const endDate = new Date(params.startDate.getTime() + duration * 60000);

  const title = encodeURIComponent(`🕌 Kajian: ${params.kajianTitle}`);
  const dates = `${formatLocalIcsDate(params.startDate)}/${formatLocalIcsDate(endDate)}`;
  const details = encodeURIComponent(
    [
      `Pemateri: ${params.speaker}`,
      params.topic ? `Tema: ${params.topic}` : '',
      `Masjid: ${params.masjidName}`,
      `Alamat: ${params.masjidAddress}`,
      params.isLiveStreamed ? 'Tersedia Live Streaming' : '',
      '',
      'Disinkronkan melalui IslamicityLink — Radar Kajian & Masjid Terdekat',
    ]
      .filter(Boolean)
      .join('\n')
  );
  const location = encodeURIComponent(`${params.masjidName}, ${params.masjidAddress}`);
  const recur = params.repeatWeekly ? '&recur=RRULE%3AFREQ%3DWEEKLY' : '';

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}${recur}`;
}

/**
 * Build Microsoft Outlook Web Calendar Deep Link URL
 */
export function buildOutlookCalendarUrl(params: {
  kajianTitle: string;
  speaker: string;
  topic?: string;
  masjidName: string;
  masjidAddress: string;
  startDate: Date;
  durationMinutes?: number;
}): string {
  const duration = params.durationMinutes ?? 90;
  const endDate = new Date(params.startDate.getTime() + duration * 60000);

  const subject = encodeURIComponent(`🕌 Kajian: ${params.kajianTitle}`);
  const startdt = encodeURIComponent(params.startDate.toISOString());
  const enddt = encodeURIComponent(endDate.toISOString());
  const body = encodeURIComponent(
    `Pemateri: ${params.speaker}\nTema: ${params.topic || '-'}\nMasjid: ${params.masjidName}\nAlamat: ${params.masjidAddress}`
  );
  const location = encodeURIComponent(`${params.masjidName}, ${params.masjidAddress}`);

  return `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${subject}&startdt=${startdt}&enddt=${enddt}&body=${body}&location=${location}`;
}

export interface IcsKajianInput {
  id: string;
  kajianTitle: string;
  speaker: string;
  topic?: string;
  masjidName: string;
  masjidAddress: string;
  lat?: number;
  lng?: number;
  startDate: Date;
  durationMinutes?: number;
  leadMinutes?: number;
  repeatWeekly?: boolean;
}

/**
 * Generates RFC 5545 .ics iCalendar content with embedded VALARM reminder
 */
export function generateKajianIcsContent(items: IcsKajianInput[]): string {
  const nowStamp = formatLocalIcsDate(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IslamicityLink//Jadwal Kajian Masjid//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Jadwal Kajian Masjid Terdekat - IslamicityLink',
  ];

  for (const item of items) {
    const duration = item.durationMinutes ?? 90;
    const endDate = new Date(item.startDate.getTime() + duration * 60000);
    const alarmLead = item.leadMinutes ?? 15;
    const description = [
      `Pemateri: ${item.speaker}`,
      item.topic ? `Tema: ${item.topic}` : '',
      `Masjid: ${item.masjidName}`,
      `Alamat: ${item.masjidAddress}`,
      'Pengingat otomatis dari IslamicityLink',
    ]
      .filter(Boolean)
      .join('\\n');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${item.id}-${item.startDate.getTime()}@islamicitylink.app`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART:${formatLocalIcsDate(item.startDate)}`);
    lines.push(`DTEND:${formatLocalIcsDate(endDate)}`);
    lines.push(`SUMMARY:${escapeIcsText(`🕌 Kajian: ${item.kajianTitle}`)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(description).replace(/\\\\n/g, '\\n')}`);
    lines.push(`LOCATION:${escapeIcsText(`${item.masjidName}, ${item.masjidAddress}`)}`);
    if (typeof item.lat === 'number' && typeof item.lng === 'number') {
      lines.push(`GEO:${item.lat};${item.lng}`);
    }
    if (item.repeatWeekly) {
      lines.push('RRULE:FREQ=WEEKLY');
    }
    lines.push('STATUS:CONFIRMED');
    lines.push('BEGIN:VALARM');
    lines.push(`TRIGGER:-PT${alarmLead}M`);
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcsText(`Pengingat Kajian ${alarmLead} menit lagi di ${item.masjidName}: ${item.kajianTitle}`)}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Triggers a browser download of an .ics calendar file
 */
export function downloadKajianIcsFile(items: IcsKajianInput[], filename = 'jadwal-kajian-masjid.ics'): void {
  const content = generateKajianIcsContent(items);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Human-readable label for alarm tone
 */
export const KAJIAN_ALARM_TONE_OPTIONS: {
  id: KajianAlarmTone;
  label: string;
  description: string;
}[] = [
  {
    id: 'GENTLE_CHIME',
    label: 'Lonceng Harmoni Lembut',
    description: 'Nada pentatonik tenang, nyaman didengar saat subuh atau majelis ilmu',
  },
  {
    id: 'ADZAN_MELODY',
    label: 'Melodi Seruan Bayati',
    description: 'Rangkaian nada terinspirasi irama muadzin masjid',
  },
  {
    id: 'TAKBIER_BELL',
    label: 'Genta Syiar Masjid',
    description: 'Denting resonansi jernih ganda yang menggugah semangat hadir kajian',
  },
  {
    id: 'CLASSIC_ALARM',
    label: 'Alarm Tegas Klasik',
    description: 'Ketukan tiga kali berulang agar tidak terlewat jadwal keberangkatan',
  },
];

export const KAJIAN_LEAD_TIME_OPTIONS: { value: KajianAlarmLeadTime; label: string }[] = [
  { value: 5, label: '5 menit sebelum mulai' },
  { value: 10, label: '10 menit sebelum mulai' },
  { value: 15, label: '15 menit sebelum mulai' },
  { value: 30, label: '30 menit sebelum mulai' },
  { value: 60, label: '1 jam sebelum mulai' },
  { value: 120, label: '2 jam sebelum mulai' },
];

/**
 * Synthesizes distinct Web Audio API alarm chimes without external audio files
 */
export function playKajianAlarmTone(
  tone: KajianAlarmTone = 'GENTLE_CHIME',
  repeatLoops: number = 1
): () => void {
  let stopped = false;
  let audioCtx: AudioContext | null = null;
  let timerId: number | null = null;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return () => {};

    audioCtx = new AudioContextClass();

    const playSequence = (loopIndex: number) => {
      if (stopped || !audioCtx || loopIndex >= repeatLoops) return;

      const now = audioCtx.currentTime;
      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.22, now);
      masterGain.connect(audioCtx.destination);

      let notes: { freq: number; time: number; dur: number; type?: OscillatorType }[] = [];

      if (tone === 'GENTLE_CHIME') {
        notes = [
          { freq: 523.25, time: 0.0, dur: 0.45, type: 'sine' },
          { freq: 659.25, time: 0.25, dur: 0.45, type: 'sine' },
          { freq: 783.99, time: 0.5, dur: 0.55, type: 'sine' },
          { freq: 1046.5, time: 0.8, dur: 0.9, type: 'sine' },
        ];
      } else if (tone === 'ADZAN_MELODY') {
        notes = [
          { freq: 392.0, time: 0.0, dur: 0.55, type: 'triangle' },
          { freq: 440.0, time: 0.45, dur: 0.65, type: 'triangle' },
          { freq: 523.25, time: 1.0, dur: 0.7, type: 'sine' },
          { freq: 493.88, time: 1.55, dur: 0.55, type: 'sine' },
          { freq: 440.0, time: 2.0, dur: 0.9, type: 'sine' },
        ];
      } else if (tone === 'TAKBIER_BELL') {
        notes = [
          { freq: 587.33, time: 0.0, dur: 0.4, type: 'sine' },
          { freq: 880.0, time: 0.05, dur: 0.6, type: 'sine' },
          { freq: 587.33, time: 0.65, dur: 0.4, type: 'sine' },
          { freq: 880.0, time: 0.7, dur: 0.85, type: 'sine' },
        ];
      } else {
        // CLASSIC_ALARM
        notes = [
          { freq: 880, time: 0.0, dur: 0.14, type: 'square' },
          { freq: 880, time: 0.2, dur: 0.14, type: 'square' },
          { freq: 880, time: 0.4, dur: 0.14, type: 'square' },
          { freq: 1046.5, time: 0.75, dur: 0.2, type: 'triangle' },
          { freq: 1046.5, time: 1.0, dur: 0.2, type: 'triangle' },
        ];
      }

      notes.forEach((n) => {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = n.type || 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.time);

        const peak = n.type === 'square' ? 0.18 : 0.35;
        gain.gain.setValueAtTime(0.001, now + n.time);
        gain.gain.exponentialRampToValueAtTime(peak, now + n.time + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(now + n.time);
        osc.stop(now + n.time + n.dur + 0.05);
      });

      if (loopIndex + 1 < repeatLoops) {
        const cycleDurationMs = tone === 'ADZAN_MELODY' ? 3200 : 2200;
        timerId = window.setTimeout(() => playSequence(loopIndex + 1), cycleDurationMs);
      }
    };

    playSequence(0);

    return () => {
      stopped = true;
      if (timerId !== null) clearTimeout(timerId);
      try {
        audioCtx?.close();
      } catch {
        // ignore
      }
    };
  } catch (err) {
    console.warn('Web Audio alarm synthesizer unavailable:', err);
    return () => {};
  }
}

/**
 * Helper to create a default KajianAlarmRule from a Masjid + KajianEvent
 */
export function buildKajianAlarmRule(
  masjid: MasjidLocation,
  kajian: KajianEvent,
  overrides?: Partial<KajianAlarmRule>
): KajianAlarmRule {
  const hhmm = overrides?.customTimeHHMM || extractHHMMFromTimeLabel(kajian.time);
  const startDate = resolveKajianStartDate(kajian.date, kajian.time, hhmm);

  return {
    id: `alarm_${masjid.id}_${kajian.id}`,
    masjidId: masjid.id,
    masjidName: masjid.name,
    masjidAddress: masjid.address,
    masjidLat: masjid.lat,
    masjidLng: masjid.lng,
    kajianId: kajian.id,
    kajianTitle: kajian.title,
    speaker: kajian.speaker,
    topic: kajian.topic,
    dateLabel: kajian.date,
    timeLabel: kajian.time,
    resolvedStartIso: startDate.toISOString(),
    customTimeHHMM: hhmm,
    leadMinutes: 15,
    tone: 'GENTLE_CHIME',
    repeatWeekly: true,
    browserPushEnabled: true,
    soundEnabled: true,
    isActive: true,
    calendarSynced: false,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Formats trigger time (start - leadMinutes) in Indonesian locale
 */
export function getAlarmTriggerDate(rule: KajianAlarmRule): Date {
  if (rule.snoozedUntilIso) {
    return new Date(rule.snoozedUntilIso);
  }
  const start = new Date(rule.resolvedStartIso);
  return new Date(start.getTime() - rule.leadMinutes * 60000);
}

export function formatIndonesianDateTime(date: Date): string {
  return date.toLocaleString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * LocalStorage persistence for user Kajian Alarms & Calendar Sync state
 */
export const KajianAlarmStorage = {
  getAlarms(): KajianAlarmRule[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(KAJIAN_ALARMS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.warn('Failed to load kajian alarms from localStorage:', err);
      return [];
    }
  },

  saveAlarms(alarms: KajianAlarmRule[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(KAJIAN_ALARMS_STORAGE_KEY, JSON.stringify(alarms));
    } catch (err) {
      console.warn('Failed to save kajian alarms to localStorage:', err);
    }
  },
};
