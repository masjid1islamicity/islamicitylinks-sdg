import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

const GEMINI_MODEL = "gemini-4-hydrogen" as const;

// Initialize Google GenAI lazily with explicit key validation
let aiClient: GoogleGenAI | null = null;
function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err: any = new Error(
      "GEMINI_API_KEY belum dikonfigurasi pada environment server. Silakan atur API key di Settings > Secrets."
    );
    err.statusCode = 503;
    err.code = "API_KEY_MISSING";
    throw err;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

function classifyGeminiError(error: any): { status: number; code: string; message: string } {
  const rawMsg = error?.message || String(error || "Unknown Gemini error");
  const statusFromErr = error?.statusCode || error?.status;

  if (error?.code === "API_KEY_MISSING" || rawMsg.includes("GEMINI_API_KEY belum dikonfigurasi")) {
    return {
      status: 503,
      code: "API_KEY_MISSING",
      message: "API Key Gemini belum dikonfigurasi pada server. Buka Settings > Secrets untuk menambahkan GEMINI_API_KEY.",
    };
  }
  if (rawMsg.includes("API_KEY_INVALID") || rawMsg.includes("API key not valid")) {
    return {
      status: 400,
      code: "API_KEY_INVALID",
      message: "API Key Gemini tidak valid. Periksa kembali nilai GEMINI_API_KEY di Settings > Secrets.",
    };
  }
  if (rawMsg.includes("PERMISSION_DENIED") || statusFromErr === 403) {
    return {
      status: 403,
      code: "PERMISSION_DENIED",
      message: "Akses ke model Gemini ditolak. Pastikan API key aktif dan memiliki izin akses.",
    };
  }
  if (rawMsg.includes("RESOURCE_EXHAUSTED") || statusFromErr === 429) {
    return {
      status: 429,
      code: "RESOURCE_EXHAUSTED",
      message: "Batas kuota permintaan Gemini tercapai. Silakan tunggu beberapa saat sebelum mencoba lagi.",
    };
  }
  return {
    status: typeof statusFromErr === "number" && statusFromErr >= 400 ? statusFromErr : 500,
    code: "GEMINI_UPSTREAM_ERROR",
    message: `Gagal berkomunikasi dengan layanan AI Gemini: ${rawMsg}`,
  };
}

interface CitationSource {
  url: string;
  title?: string;
}

function extractUrlCitations(steps: any[] | undefined): CitationSource[] {
  const byUrl = new Map<string, CitationSource>();
  for (const step of steps ?? []) {
    if (step?.type === "model_output") {
      for (const block of step.content ?? []) {
        if (block?.type === "text") {
          for (const ann of block.annotations ?? []) {
            if (ann?.type === "url_citation" && ann.url && !byUrl.has(ann.url)) {
              byUrl.set(ann.url, { url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }
  return Array.from(byUrl.values());
}

const PLATFORM_TAB_LABELS: Record<string, string> = {
  "dashboard": "Beranda Utama",
  "islamicity-talks": "IslamicityTalks Live",
  "zakat-blockchain": "Kalkulator & Zakat Blockchain",
  "wakaf-qurban": "Wakaf Tunai & Qurban NFT",
  "donations": "Donasi Lembaga Resmi",
  "hajj-umrah": "Panduan Haji & Umrah",
  "lynk-hub": "Lynk.id Creator Hub",
  "forum": "Forum Silaturahmi",
  "masjid-finder": "Cari Masjid & Alarm Kajian",
  "analytics-audit": "Audit Ledger & Ekspor PDF",
  "sdgs": "SDGs & Maqashid Syariah",
};

interface AssistantAction {
  type: "navigate" | "calculation";
  tabId?: string;
  label: string;
  reason?: string;
  summary?: string;
}

function executeAssistantTool(
  name: string,
  args: Record<string, any>,
  liveGoldPrice: number,
  liveNisab: number
): { result: Record<string, any>; action?: AssistantAction } {
  if (name === "calculate_zakat") {
    const zakatType = String(args.zakatType || "maal").toLowerCase();
    const amount = Number(args.wealthOrMonthlyIncome) || 0;
    const deduction = Number(args.monthlyExpensesOrDebt) || 0;
    const goldGrams = Number(args.goldGrams) || 0;

    if (zakatType === "profesi" || zakatType === "penghasilan") {
      const monthlyNet = Math.max(0, amount - deduction);
      const annualized = monthlyNet * 12;
      const monthlyNisab = Math.round(liveNisab / 12);
      const eligible = monthlyNet >= monthlyNisab;
      const zakatDueMonthly = eligible ? Math.round(monthlyNet * 0.025) : 0;
      return {
        result: {
          zakatType: "Zakat Penghasilan / Profesi",
          monthlyNetIdr: monthlyNet,
          annualizedNetIdr: annualized,
          nisabMonthlyThresholdIdr: monthlyNisab,
          nisabAnnualThresholdIdr: liveNisab,
          eligible,
          recommendedZakatPerMonthIdr: zakatDueMonthly,
          recommendedInfaqIfBelowNisab: eligible ? 0 : Math.round(monthlyNet * 0.025),
          bszTaxEligible: true,
        },
        action: {
          type: "navigate",
          tabId: "zakat-blockchain",
          label: "Buka Kalkulator Zakat Blockchain",
          reason: eligible
            ? `Estimasi zakat profesi Rp ${zakatDueMonthly.toLocaleString("id-ID")}/bulan siap ditunaikan & tercatat BSZ.`
            : "Hitung detail atau salurkan infak produktif pada tab Zakat Blockchain.",
        },
      };
    }

    if (zakatType === "emas") {
      const totalValue = goldGrams > 0 ? Math.round(goldGrams * liveGoldPrice) : amount;
      const eligible = goldGrams > 0 ? goldGrams >= 85 : totalValue >= liveNisab;
      const zakatDue = eligible ? Math.round(totalValue * 0.025) : 0;
      return {
        result: {
          zakatType: "Zakat Emas (24K Reference)",
          goldGrams,
          goldPricePerGramIdr: liveGoldPrice,
          totalValueIdr: totalValue,
          nisabGrams: 85,
          nisabIdr: liveNisab,
          eligible,
          zakatDueIdr: zakatDue,
          haulRequirement: "Tersimpan penuh 1 tahun Hijriah/Masehi (1 Haul)",
        },
        action: {
          type: "navigate",
          tabId: "zakat-blockchain",
          label: "Tunaikan Zakat Emas di Blockchain",
          reason: eligible
            ? `Kewajiban zakat emas 2,5% = Rp ${zakatDue.toLocaleString("id-ID")}.`
            : "Belum mencapai nisab 85 gram emas.",
        },
      };
    }

    // Default: Zakat Maal / Saham
    const netWealth = Math.max(0, amount - deduction);
    const eligible = netWealth >= liveNisab;
    const zakatDue = eligible ? Math.round(netWealth * 0.025) : 0;
    return {
      result: {
        zakatType: zakatType === "saham" ? "Zakat Saham & Investasi Syariah" : "Zakat Maal (Harta Simpanan)",
        netWealthIdr: netWealth,
        nisab85gGoldIdr: liveNisab,
        eligible,
        zakatDueIdr: zakatDue,
        haulNote: "Wajib apabila harta telah mencapai nisab & mengendap 1 haul.",
        bszTaxEligible: true,
      },
      action: {
        type: "navigate",
        tabId: "zakat-blockchain",
        label: "Catat Zakat & Unduh BSZ Resmi",
        reason: eligible
          ? `Nilai zakat 2,5% = Rp ${zakatDue.toLocaleString("id-ID")}`
          : "Pantau progres menuju nisab di Kalkulator Zakat.",
      },
    };
  }

  if (name === "simulate_wakaf_qurban") {
    const programType = String(args.programType || "wakaf_tunai");
    const principal = Math.max(50000, Number(args.amountIdr) || 1000000);
    if (programType === "qurban") {
      return {
        result: {
          programType: "Qurban Blockchain + Sertifikat NFT",
          estimatedAmountIdr: principal,
          features: [
            "Tracking penyembelihan real-time & geotagging wilayah 3T/krisis",
            "Sertifikat Digital NFT Immutable + Dokumen PDF berstempel digital",
          ],
        },
        action: {
          type: "navigate",
          tabId: "wakaf-qurban",
          label: "Pilih Hewan Qurban NFT",
          reason: "Daftar paket kambing/sapi qurban transparan dengan sertifikat NFT & PDF resmi.",
        },
      };
    }

    const annualYieldMin = Math.round(principal * 0.068);
    const annualYieldMax = Math.round(principal * 0.085);
    return {
      result: {
        programType: "Wakaf Tunai Produktif Blockchain",
        principalLockedForeverIdr: principal,
        projectedAnnualBenefitIdr: { min: annualYieldMin, max: annualYieldMax },
        beneficiaries: "Beasiswa santri tahfidz, sumur air bersih desa, modal UMKM bebas riba",
        certificateFormat: "NFT Sertifikat Wakaf + PDF Stempel Digital Nazhir",
      },
      action: {
        type: "navigate",
        tabId: "wakaf-qurban",
        label: "Salurkan Wakaf Tunai NFT",
        reason: `Pokok Rp ${principal.toLocaleString("id-ID")} abadi, proyeksi manfaat ±Rp ${annualYieldMin.toLocaleString("id-ID")}–Rp ${annualYieldMax.toLocaleString("id-ID")}/thn.`,
      },
    };
  }

  if (name === "navigate_platform") {
    const tabId = String(args.tabId || "dashboard");
    const cleanTab = PLATFORM_TAB_LABELS[tabId] ? tabId : "dashboard";
    const label = String(args.label || `Buka ${PLATFORM_TAB_LABELS[cleanTab]}`);
    const reason = String(args.reason || "");
    return {
      result: { ok: true, targetTab: cleanTab, tabName: PLATFORM_TAB_LABELS[cleanTab] },
      action: {
        type: "navigate",
        tabId: cleanTab,
        label,
        reason,
      },
    };
  }

  return { result: { error: `Unknown tool ${name}` } };
}

// Upgraded Smart Virtual Assistant Endpoint (SSE Streaming + Gemini 4 Interactions API + Tools + Google Search)
app.post("/api/ai/assistant", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  let clientClosed = false;
  req.on("close", () => {
    clientClosed = true;
  });

  const sendEvent = (event: string, data: any) => {
    if (clientClosed) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const {
      messages = [],
      persona = "general",
      contextSnapshot = {},
      enableWebSearch = false,
      language = "id",
    } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      sendEvent("error", { code: "BAD_REQUEST", message: "Pesan percakapan tidak boleh kosong." });
      return res.end();
    }

    const ai = getAIClient();
    const goldPrice = Number(contextSnapshot.goldPricePerGram) || 1450000;
    const nisab = Number(contextSnapshot.nisabMaalAmount) || goldPrice * 85;

    const personaFocusMap: Record<string, string> = {
      general: "General IslamicityLink Concierge covering Zakat, Wakaf & Qurban NFT, SDGs & Maqashid Syariah, Kajian & Masjid Finder, Haji/Umrah, Lynk.id Creator Hub, and Audit Ledger.",
      zakat: "Pakar Fikih Zakat, Perhitungan Nisab/Haul, 8 Asnaf (QS At-Taubah: 60), serta Bukti Setor Zakat (BSZ) pengurang pajak SPT sesuai UU No. 23/2011.",
      wakaf: "Konsultan Wakaf Tunai Produktif, Qurban Blockchain, dan verifikasi Sertifikat NFT & Dokumen PDF berstempel digital resmi Nazhir.",
      sdgs: "Pakar Integrasi SDGs PBB 2030 dengan 5 Pilar Maqashid Syariah (Hifz al-Din, al-Nafs, al-Aql, al-Nasl, al-Mal) serta strategi dampak sosial terukur.",
      ibadah: "Asisten Ibadah, Panduan Kajian Masjid Terdekat, Alarm Pengingat Masjid, Manasik Haji & Umrah, serta adab muamalah sehari-hari.",
    };

    const systemInstruction = `Anda adalah **IslamicityLink Virtual Assistant** — asisten cerdas, amanah, dan berdaya tinggi yang terintegrasi langsung dengan ekosistem platform **IslamicityLink x Lynk.id**.

FOKUS MODE AKTIF (${persona.toUpperCase()}): ${personaFocusMap[persona] || personaFocusMap.general}

KONTEKS REAL-TIME PLATFORM PENGGUNA SAAT INI:
- Bahasa antarmuka pengguna: ${language} (jawablah dalam bahasa yang sesuai dengan pertanyaan pengguna, default Bahasa Indonesia yang hangat & berwibawa).
- Harga emas 24K acuan saat ini: Rp ${goldPrice.toLocaleString("id-ID")}/gram.
- Nilai Nisab Emas 85g saat ini: Rp ${nisab.toLocaleString("id-ID")}.
- Tab aktif pengguna: ${contextSnapshot.activeTab || "dashboard"}.
- Total transaksi donasi/zakat tercatat: ${contextSnapshot.txCount ?? 0} transaksi (total Rp ${Number(contextSnapshot.totalContributed || 0).toLocaleString("id-ID")}).
- Sertifikat Wakaf & Qurban NFT dimiliki: ${contextSnapshot.nftCount ?? 0} sertifikat.
- Masjid tersimpan & alarm kajian aktif: ${contextSnapshot.savedMasjidCount ?? 0} masjid / ${contextSnapshot.alarmsCount ?? 0} alarm.
- Progress Aksi SDGs Umat: ${contextSnapshot.sdgCompletedCount ?? 0} dari ${contextSnapshot.sdgTargetCount ?? 6} target aktif.

PETA MODUL NAVIGASI PLATFORM (gunakan tool \`navigate_platform\` jika sangat membantu mengarahkan pengguna):
- \`dashboard\`: Beranda & ringkasan seluruh ekosistem
- \`zakat-blockchain\`: Kalkulator Zakat (Maal, Profesi, Emas, Saham), AI Advisor & pembayaran Zakat L2
- \`wakaf-qurban\`: Wakaf Tunai Produktif, Qurban Blockchain, Sertifikat NFT & unduh PDF Stempel Digital
- \`donations\`: Kampanye donasi resmi BAZNAS/LAZ + pemindai QR verifikasi donasi
- \`sdgs\`: Peta SDGs 2030 berbasis 5 Pilar Maqashid Syariah & unduh Laporan SDGs PDF
- \`masjid-finder\`: Radar Masjid Terdekat, Jadwal Kajian, Sinkronisasi Kalender (.ics) & Alarm Kajian
- \`analytics-audit\`: Grafik tren donasi bulanan, Audit Explorer SHA-256 & Ekspor PDF Laporan
- \`hajj-umrah\`: Panduan Manasik & Pelacakan Ibadah Haji/Umrah
- \`lynk-hub\`: Kolaborasi materi & donasi kreator Muslim Lynk.id
- \`islamicity-talks\`: Kajian & siaran dakwah langsung
- \`forum\`: Forum Silaturahmi & diskusi umat

ATURAN PERILAKU & KEAMANAN:
1. Berikan jawaban akurat, terstruktur rapi dengan Markdown (heading ringkas, poin bernomor/bullet, cetak tebal untuk angka penting), dan berlandaskan kaidah Al-Qur'an, Hadits shahih, atau fatwa DSN-MUI jika menyangkut hukum syariah.
2. Saat pengguna menyebut angka gaji/tabungan/emas atau bertanya simulasi zakat/wakaf/qurban, PANGGIL tool \`calculate_zakat\` atau \`simulate_wakaf_qurban\` agar perhitungannya presisi sesuai harga emas sistem.
3. Saat relevan mengarahkan pengguna ke fitur aplikasi tertentu, panggil tool \`navigate_platform\` agar tombol pintas langsung muncul di chat.
4. Jangan pernah mengarang URL eksternal; gunakan URL hanya jika berasal dari hasil Google Search grounding.`;

    const tools: any[] = [
      {
        type: "function",
        name: "calculate_zakat",
        description: "Calculate accurate Zakat Maal, Zakat Profesi, Zakat Emas, or Zakat Saham based on live platform gold price and 85g nisab benchmark.",
        parameters: {
          type: "object",
          properties: {
            zakatType: {
              type: "string",
              description: "One of: maal, profesi, emas, saham",
            },
            wealthOrMonthlyIncome: {
              type: "number",
              description: "Total net wealth in IDR (for maal/saham) or gross monthly income in IDR (for profesi).",
            },
            monthlyExpensesOrDebt: {
              type: "number",
              description: "Due debt or monthly basic living expenses in IDR to deduct before calculating zakat.",
            },
            goldGrams: {
              type: "number",
              description: "Weight of gold in grams (used when zakatType is emas).",
            },
          },
          required: ["zakatType"],
        },
      },
      {
        type: "function",
        name: "simulate_wakaf_qurban",
        description: "Simulate productive Wakaf Tunai annual impact or Qurban Blockchain NFT benefits.",
        parameters: {
          type: "object",
          properties: {
            programType: {
              type: "string",
              description: "Either 'wakaf_tunai' or 'qurban'",
            },
            amountIdr: {
              type: "number",
              description: "Nominal amount in Indonesian Rupiah (IDR).",
            },
          },
          required: ["programType"],
        },
      },
      {
        type: "function",
        name: "navigate_platform",
        description: "Provide an interactive one-click button so the user can open a specific IslamicityLink module tab.",
        parameters: {
          type: "object",
          properties: {
            tabId: {
              type: "string",
              description: "Target tab ID: dashboard, zakat-blockchain, wakaf-qurban, donations, sdgs, masjid-finder, analytics-audit, hajj-umrah, lynk-hub, islamicity-talks, forum",
            },
            label: {
              type: "string",
              description: "Short call-to-action label in the user's language (e.g. 'Buka Kalkulator Zakat').",
            },
            reason: {
              type: "string",
              description: "Short 1-sentence reason why opening this tab helps the user.",
            },
          },
          required: ["tabId", "label"],
        },
      },
    ];

    if (enableWebSearch) {
      tools.unshift({ type: "google_search" });
    }

    // Build structured multi-turn input steps (limit last 12 turns for crisp focus)
    const trimmedHistory = messages.slice(-12);
    const inputTurns: any[] = trimmedHistory.map((m: any) => {
      const roleType = m.role === "assistant" ? "model_output" : "user_input";
      return {
        type: roleType,
        content: [{ type: "text", text: String(m.text || m.content || "") }],
      };
    });

    const collectedActions: AssistantAction[] = [];
    const collectedSourcesMap = new Map<string, CitationSource>();

    const mergeCitations = (steps?: any[]) => {
      for (const s of extractUrlCitations(steps)) {
        if (!collectedSourcesMap.has(s.url)) {
          collectedSourcesMap.set(s.url, s);
        }
      }
    };

    const stream1 = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: inputTurns,
      system_instruction: systemInstruction,
      tools,
      stream: true,
      generation_config: { thinking_level: "low" },
    });

    let completedInteraction1: any = null;
    for await (const event of stream1 as any) {
      if (clientClosed) break;
      if (event.event_type === "step.delta" && event.delta?.type === "text" && event.delta.text) {
        sendEvent("delta", { text: event.delta.text });
      } else if (event.event_type === "interaction.completed") {
        completedInteraction1 = event.interaction;
      }
    }

    if (completedInteraction1) {
      mergeCitations(completedInteraction1.steps);
    }

    const functionCalls = (completedInteraction1?.steps ?? []).filter(
      (step: any) => step?.type === "function_call"
    );

    if (!clientClosed && functionCalls.length > 0 && completedInteraction1?.id) {
      sendEvent("tool_status", {
        tools: functionCalls.map((c: any) => c.name),
      });

      const resultSteps = functionCalls.map((call: any) => {
        const exec = executeAssistantTool(call.name, call.arguments || {}, goldPrice, nisab);
        if (exec.action) {
          collectedActions.push(exec.action);
        }
        return {
          type: "function_result" as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(exec.result),
        };
      });

      const stream2 = await ai.interactions.create({
        model: GEMINI_MODEL,
        previous_interaction_id: completedInteraction1.id,
        input: resultSteps,
        tools,
        stream: true,
        generation_config: { thinking_level: "low" },
      });

      let completedInteraction2: any = null;
      for await (const event of stream2 as any) {
        if (clientClosed) break;
        if (event.event_type === "step.delta" && event.delta?.type === "text" && event.delta.text) {
          sendEvent("delta", { text: event.delta.text });
        } else if (event.event_type === "interaction.completed") {
          completedInteraction2 = event.interaction;
        }
      }

      if (completedInteraction2) {
        mergeCitations(completedInteraction2.steps);
      }
    }

    sendEvent("meta", {
      sources: Array.from(collectedSourcesMap.values()),
      actions: collectedActions,
    });
    sendEvent("done", { ok: true });
    return res.end();
  } catch (error: any) {
    console.error("Virtual Assistant Stream Error:", error);
    const classified = classifyGeminiError(error);
    sendEvent("error", {
      status: classified.status,
      code: classified.code,
      message: classified.message,
    });
    return res.end();
  }
});

// Dedicated AI Zakat Conversational Chatbot Endpoint (Upgraded to Gemini 4 Interactions API)
app.post("/api/ai/zakat-chat", async (req, res) => {
  try {
    const {
      messages = [],
      currency = "IDR",
      goldPrice = 1450000,
      nisab = 123250000,
      language = "id",
    } = req.body;

    const lastUserMessage = messages.length > 0 ? messages[messages.length - 1].content : "";
    if (!lastUserMessage) {
      return res.status(400).json({ error: "No user message provided" });
    }

    const ai = getAIClient();
    const currencySymbol =
      currency === "USD" ? "$" : currency === "MYR" ? "RM " : currency === "SAR" ? "SAR " : currency === "EUR" ? "€" : currency === "SGD" ? "S$" : "Rp ";

    const systemPrompt = `Anda adalah "AI Zakat & Sharia Scholar Bot" yang tertanam dalam platform IslamicityLink x Lynk.id (Zakat Blockchain L2 Explorer & Calculator).
Tugas utama Anda adalah membimbing umat Islam dalam memahami fikih zakat, kelayakan kewajiban zakat, perhitungan nisab berdasarkan mata uang lokal (${currency}), dan ketentuan khusus penyaluran dana amal/mustahik:

1. KELAYAKAN ZAKAT: Muslim, merdeka, milik sempurna (al-milkut taam), mencapai nisab, dan 1 haul untuk harta simpanan/emas/perniagaan/saham; zakat profesi ditunaikan saat menerima penghasilan (Fatwa MUI No. 3/2003); hutang jatuh tempo kebutuhan pokok dikurangkan terlebih dahulu.
2. ATURAN NISAB (${currency}): Nisab Emas 85g = ${currencySymbol}${Number(nisab).toLocaleString("id-ID")} (harga emas acuan ${currencySymbol}${Number(goldPrice).toLocaleString("id-ID")}/g), Perak 595g, Padi 653kg. Kadar standar 2,5%.
3. KETENTUAN 8 ASNAF (QS At-Taubah: 60) & BSZ PAJAK (UU No. 23/2011 Pasal 22).
4. Format Markdown yang rapi, ramah, dan akurat. Bahasa: ${language}.`;

    const inputSteps = messages.slice(-10).map((m: any) => ({
      type: m.role === "assistant" ? ("model_output" as const) : ("user_input" as const),
      content: [{ type: "text" as const, text: String(m.content || "") }],
    }));

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: inputSteps,
      system_instruction: systemPrompt,
      store: false,
      generation_config: { thinking_level: "low" },
    });

    const reply = interaction.output_text || "Mohon maaf, penasihat AI Zakat tidak menghasilkan jawaban. Silakan coba lagi.";
    return res.json({ reply });
  } catch (error: any) {
    console.error("AI Zakat Chat Error:", error);
    const classified = classifyGeminiError(error);
    return res.status(classified.status).json({ error: classified.message, code: classified.code });
  }
});

// AI Sharia & Zakat Consultation Endpoint (Upgraded to Gemini 4 Interactions API)
app.post("/api/ai/consult", async (req, res) => {
  try {
    const { message, context, language = "id" } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const ai = getAIClient();
    const systemPrompt = `Anda adalah "IslamicityLink Virtual Assistant" (didukung kolaborasi ekosistem Lynk.id), asisten kecerdasan buatan terpercaya dalam fikih muamalah, perhitungan zakat (maal, profesi, emas, perniagaan, saham), wakaf produktif & qurban blockchain, SDGs berbasis Maqashid Syariah, serta pemberdayaan ekonomi umat Islam global.
Berikan jawaban yang akurat, santun, berlandaskan Al-Qur'an, Hadits shahih, fatwa DSN-MUI/ulama terpercaya, dan berikan rincian matematis jika ditanya tentang nisab (patokan ~85 gram emas) atau kadar 2.5%.
Bahasa respon: ${language}. Format output dalam Markdown rapi.`;

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: `Konteks pengguna: ${context || "Pengguna platform IslamicityLink"}\n\nPertanyaan/Konsultasi: ${message}`,
      system_instruction: systemPrompt,
      store: false,
      generation_config: { thinking_level: "low" },
    });

    const reply = interaction.output_text || "Mohon maaf, tidak ada respons yang diterima. Silakan ulangi pertanyaan Anda.";
    return res.json({ reply });
  } catch (error: any) {
    console.error("AI Consultation Error:", error);
    const classified = classifyGeminiError(error);
    return res.status(classified.status).json({ error: classified.message, code: classified.code });
  }
});

// Dedicated AI Zakat Advisor Endpoint (Upgraded to Gemini 4 Interactions API)
app.post("/api/ai/zakat-advisor", async (req, res) => {
  try {
    const {
      mode = "ANALYZE_PROFILE",
      history = [],
      currentCalculation = {},
      goldPrice = 1450000,
      nisab = 123250000,
      campaigns = [],
      userQuery = "",
      language = "id",
    } = req.body;

    const totalHistoricalAmount = history.reduce((sum: number, tx: any) => sum + (Number(tx.amount) || 0), 0);
    const zakatTxs = history.filter((tx: any) => tx.type && tx.type.startsWith("ZAKAT"));
    const lastZakatTx = zakatTxs.length > 0 ? zakatTxs[0] : null;
    const ai = getAIClient();

    if (mode === "CHAT_CONSULT") {
      const chatPrompt = `Data pengguna IslamicityLink x Lynk.id:
- Total riwayat donasi on-chain: Rp ${totalHistoricalAmount.toLocaleString("id-ID")}
- Transaksi zakat terakhir: ${lastZakatTx ? `${lastZakatTx.type} sejumlah Rp ${Number(lastZakatTx.amount).toLocaleString("id-ID")} pada ${lastZakatTx.timestamp}` : "Belum ada catatan zakat"}
- Harga emas terkini: Rp ${goldPrice.toLocaleString("id-ID")}/gram (Nisab 85g = Rp ${nisab.toLocaleString("id-ID")})
- Pertanyaan spesifik pengguna: "${userQuery}"

Berikan nasehat syariah praktis, optimasi waktu pembayaran (haul, Ramadhan, atau siklus payroll), rekomendasi alokasi 8 Asnaf, serta panduan pengurangan pajak SPT. Gunakan bahasa ${language}, format Markdown terstruktur.`;

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: chatPrompt,
        system_instruction: "Anda adalah pakar penasihat syariah dan perencana zakat digital terkemuka.",
        store: false,
        generation_config: { thinking_level: "low" },
      });

      return res.json({
        reply: interaction.output_text || "Mohon maaf, penasihat AI tidak mengembalikan respons.",
      });
    }

    // Default: ANALYZE_PROFILE structured JSON output
    const analysisSchema = {
      type: "object",
      properties: {
        summary: {
          type: "object",
          properties: {
            totalContributed: { type: "number" },
            givingFrequency: { type: "string" },
            dominantAsnaf: { type: "string" },
            lastZakatDate: { type: "string" },
          },
          required: ["totalContributed", "givingFrequency", "dominantAsnaf", "lastZakatDate"],
        },
        optimalTiming: {
          type: "object",
          properties: {
            recommendedDate: { type: "string" },
            haulStatus: { type: "string" },
            haulProgressPercent: { type: "number" },
            timingRationale: { type: "string" },
            seasonalityMilestones: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  milestone: { type: "string" },
                  dateLabel: { type: "string" },
                  virtue: { type: "string" },
                  urgencyLevel: { type: "string", enum: ["HIGH", "MEDIUM", "NORMAL"] },
                },
                required: ["milestone", "dateLabel", "virtue", "urgencyLevel"],
              },
            },
          },
          required: ["recommendedDate", "haulStatus", "haulProgressPercent", "timingRationale", "seasonalityMilestones"],
        },
        recommendedFunds: {
          type: "array",
          items: {
            type: "object",
            properties: {
              campaignId: { type: "string" },
              charityId: { type: "string" },
              charityName: { type: "string" },
              title: { type: "string" },
              asnafCategory: { type: "string" },
              matchScore: { type: "number" },
              recommendedPercentage: { type: "number" },
              urgencyReason: { type: "string" },
              impactProjection: { type: "string" },
            },
            required: ["campaignId", "charityId", "charityName", "title", "asnafCategory", "matchScore", "recommendedPercentage", "urgencyReason", "impactProjection"],
          },
        },
        asnafDistribution: {
          type: "array",
          items: {
            type: "object",
            properties: {
              asnaf: { type: "string" },
              percentage: { type: "number" },
              reason: { type: "string" },
            },
            required: ["asnaf", "percentage", "reason"],
          },
        },
        shariaAdviceNarrative: { type: "string" },
      },
      required: ["summary", "optimalTiming", "recommendedFunds", "asnafDistribution", "shariaAdviceNarrative"],
    };

    const analysisPrompt = `Analisis data portofolio zakat muzakki berikut dan hasilkan rekomendasi strategis dalam JSON terstruktur:
DATA MUZAKKI:
- Riwayat transaksi donasi/zakat: ${JSON.stringify(history.map((t: any) => ({ type: t.type, amount: t.amount, date: t.timestamp, asnaf: t.asnafTarget, charity: t.charityName })))}
- Total riwayat terhimpun: Rp ${totalHistoricalAmount.toLocaleString("id-ID")}
- Perhitungan kalkulator aktif: ${JSON.stringify(currentCalculation)}
- Acuan emas: Rp ${goldPrice.toLocaleString("id-ID")}/g | Nisab: Rp ${nisab.toLocaleString("id-ID")}
- Daftar kampanye terverifikasi saat ini: ${JSON.stringify(campaigns.map((c: any) => ({ id: c.id, title: c.title, category: c.category, asnaf: c.asnafCategory, target: c.targetAmount, collected: c.collectedAmount, isUrgent: c.isUrgent })))}

Bahasa narasi: ${language}.`;

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      input: analysisPrompt,
      response_format: analysisSchema as any,
      store: false,
      generation_config: { thinking_level: "low" },
    });

    if (!interaction.output_text) {
      return res.status(502).json({ error: "Model AI tidak mengembalikan data analisis." });
    }

    const parsedResult = JSON.parse(interaction.output_text.trim());
    return res.json(parsedResult);
  } catch (error: any) {
    console.error("Zakat Advisor Error:", error);
    const classified = classifyGeminiError(error);
    return res.status(classified.status).json({ error: classified.message, code: classified.code });
  }
});

// Blockchain Transaction Audit Verification Endpoint
app.post("/api/blockchain/verify-tx", (req, res) => {
  const { txHash, blockNumber } = req.body;
  if (!txHash) {
    return res.status(400).json({ error: "txHash is required" });
  }

  // Simulated cryptographic verification
  res.json({
    verified: true,
    txHash,
    blockNumber: blockNumber || 148293,
    merkleRoot: "0x8f3c9e7b2a114d56789abcdef0123456789abcdef0123456789abcdef0123456",
    consensus: "Proof-of-Authority (Multi-Amil Sharia Nodes)",
    auditors: [
      "BAZNAS Audit Node #01",
      "Kemenag RI Sharia Watchdog",
      "Dompet Dhuafa Node",
      "Lynk.id Sharia Tech Node"
    ],
    timestamp: new Date().toISOString(),
    status: "CONFIRMED_IMMUTABLE",
    complianceRating: "100% Syariah Compliant (DSN-MUI)",
  });
});

// Digital Payment Gateway Simulation Endpoint (Lynk.id Pay, QRIS, VA, Crypto)
app.post("/api/payments/create-intent", (req, res) => {
  const { amount, donorName, campaignId, paymentMethod, isAnonymous } = req.body;
  const txId = "TX-ISL-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
  const txHash = "0x" + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  
  res.json({
    success: true,
    txId,
    txHash,
    amount: Number(amount) || 50000,
    donorName: isAnonymous ? "Hamba Allah (Terenkripsi E2E)" : (donorName || "Dermawan Muslim"),
    paymentMethod: paymentMethod || "QRIS",
    status: "SETTLED",
    blockchainBlock: 148293,
    settledAt: new Date().toISOString(),
    auditReceiptUrl: `/api/receipt/${txId}`,
  });
});

// Setup Vite middleware for development and static serving for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`IslamicityLink platform running on port ${PORT}`);
  });
}

startServer();
