// KADANS v47 — AI Vision Treadmill OCR & Smart Session Coach Engine
// Zero hardcoded secrets: uses Cloudflare Worker relay (/ai/*) or optional user-saved localStorage Gemini key,
// with a deterministic offline biomechanical coach fallback that works 100% offline.

import {
  toNum,
  est1RM,
  normalizeSetType,
  isCompoundExercise,
  computePeakRecovery,
  computeCardioMetrics,
  getCoreWorkingSets,
} from './analytics.js?v=49';

const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const AI_TIMEOUT_MS = 22000;

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = AI_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {}
    return { ok: res.ok, status: res.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

const FORBIDDEN_COACH_RE = /\b(squat\w*|goblet|lunge\w*|bulgarian|push[-\s]*ups?|pull[-\s]*ups?|chin[-\s]*ups?|dips?|burpees?|planks?|sit[-\s]*ups?|body\s*weight|bodyweight)\b|(şınav|barfiks|mekik|vücut\s*ağırlığı)/i;

export function containsForbiddenCoachText(text = '') {
  return FORBIDDEN_COACH_RE.test(String(text || ''));
}

export async function compressImageFileToBase64(file, { maxDim = 1024, quality = 0.78 } = {}) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Lütfen geçerli bir fotoğraf seç.');
  }
  if (file.size > 18 * 1024 * 1024) {
    throw new Error('Fotoğraf çok büyük (maks 18 MB).');
  }

  let objectUrl = '';
  let imgSrc = '';
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    objectUrl = URL.createObjectURL(file);
    imgSrc = objectUrl;
  } else {
    imgSrc = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
      reader.readAsDataURL(file);
    });
  }

  let img;
  try {
    img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel çözümlenemedi.'));
      el.src = imgSrc;
    });
  } finally {
    if (objectUrl) {
      try { URL.revokeObjectURL(objectUrl); } catch {}
    }
  }

  const srcW = img.naturalWidth || img.width || 800;
  const srcH = img.naturalHeight || img.height || 600;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const dstW = Math.max(1, Math.round(srcW * scale));
  const dstH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = dstW;
  canvas.height = dstH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Görsel işleyici başlatılamadı.');
  ctx.drawImage(img, 0, 0, dstW, dstH);

  const jpegUrl = canvas.toDataURL('image/jpeg', quality);
  const commaIdx = jpegUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? jpegUrl.slice(commaIdx + 1) : jpegUrl;
  return {
    mimeType: 'image/jpeg',
    base64,
    width: dstW,
    height: dstH,
  };
}

function sanitizeOcrResult(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const clamp = (v, min, max, dec = 2) => {
    const n = toNum(v);
    if (n <= 0) return 0;
    const c = Math.min(max, Math.max(min, n));
    const f = Math.pow(10, dec);
    return Math.round(c * f) / f;
  };
  let durationMin = clamp(raw.durationMin, 0, 360, 1);
  // If duration was returned as MM:SS string in raw.durationText
  if (!durationMin && typeof raw.durationText === 'string') {
    const parts = raw.durationText.trim().split(':').map(Number);
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      durationMin = Math.round((parts[0] + parts[1] / 60) * 10) / 10;
    } else if (parts.length === 3 && parts.every(Number.isFinite)) {
      durationMin = Math.round((parts[0] * 60 + parts[1] + parts[2] / 60) * 10) / 10;
    }
  }
  const distanceKm = clamp(raw.distanceKm, 0, 100, 2);
  const elevationM = Math.round(clamp(raw.elevationM, 0, 5000, 0));
  const inclinePct = clamp(raw.inclinePct, 0, 30, 1);
  const speedKmh = clamp(raw.speedKmh, 0, 25, 1);
  const calories = Math.round(clamp(raw.calories, 0, 4000, 0));

  if (!durationMin && !distanceKm && !elevationM && !inclinePct) {
    return null;
  }
  return {
    durationMin: durationMin ? Math.round(durationMin) : 0,
    distanceKm,
    elevationM,
    inclinePct,
    speedKmh,
    calories,
    summaryTr: String(raw.summaryTr || '').trim().slice(0, 180),
  };
}

function extractGeminiJsonText(respJson) {
  const parts = respJson?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p) => p?.text || '').join('').trim();
  if (!text) return null;
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {}
    }
    return null;
  }
}

export async function extractCardioFromTreadmillPhoto(file, { workerUrl = '', pushApiKey = '', geminiApiKey = '' } = {}) {
  const img = await compressImageFileToBase64(file);
  const cleanGeminiKey = String(geminiApiKey || '').trim();
  const cleanPushKey = String(pushApiKey || '').trim();

  const prompt = [
    'Bu bir spor salonu koşu bandı / kardiyo makinesi (ör. Technogym, LifeFitness, Matrix) ekran fotoğrafıdır.',
    'Ekrandaki antrenman özet değerlerini dikkatle oku ve SADECE geçerli bir JSON nesnesi döndür:',
    '{"durationMin": number, "durationText": "MM:SS", "distanceKm": number, "elevationM": number, "inclinePct": number, "speedKmh": number, "calories": number, "summaryTr": "kısa özet"}',
    'Kurallar: Süreyi dakikaya çevir (ör. 13:10 -> 13). Mesafe km cinsinden (ör. 1.08). Tırmanış/Climb/Elevation Gain metre cinsinden (ör. 100). Bulunamayan alanlara 0 yaz.',
  ].join('\n');

  // 1. Direct Gemini REST call if user saved personal key in localStorage
  if (cleanGeminiKey) {
    const res = await fetchJsonWithTimeout(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanGeminiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: img.mimeType, data: img.base64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!res.ok) {
      throw new Error(res.status === 400 || res.status === 403 ? 'Gemini API anahtarı geçersiz — Ayarlardan kontrol et.' : `AI okuma hatası (${res.status})`);
    }
    const parsed = sanitizeOcrResult(extractGeminiJsonText(res.json));
    if (!parsed) throw new Error('Ekrandaki kardiyo rakamları net okunamadı.');
    return { ok: true, ...parsed, source: 'gemini-direct' };
  }

  // 2. Cloudflare Worker relay (/ai/cardio-ocr)
  if (workerUrl) {
    const headers = { 'Content-Type': 'application/json' };
    if (cleanPushKey) headers['X-Kadans-Key'] = cleanPushKey;
    const res = await fetchJsonWithTimeout(`${workerUrl.replace(/\/$/, '')}/ai/cardio-ocr`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        mimeType: img.mimeType,
        imageBase64: img.base64,
      }),
    });
    if (res.ok && res.json?.ok) {
      const parsed = sanitizeOcrResult(res.json.data || res.json);
      if (!parsed) throw new Error('Ekrandaki kardiyo rakamları net okunamadı.');
      return { ok: true, ...parsed, source: 'worker' };
    }
    if (res.status === 401 || res.status === 404 || res.status === 501) {
      throw new Error('AI Ekran Okuma için Ayarlar > AI Asistan bölümünden Gemini anahtarı ekle.');
    }
    throw new Error(res.json?.error || 'Koşu bandı ekranı okunamadı.');
  }

  throw new Error('Ayarlar > AI Asistan bölümünden Gemini API anahtarı ekle.');
}

// ---------------- DETERMINISTIC OFFLINE + GEMINI SESSION COACH ----------------

export function buildOfflineCoachAnalysis(workout, { getInfo, getPeakPR, recommendations = [] } = {}) {
  const exercises = Array.isArray(workout?.exercises) ? workout.exercises : [];
  const bullets = [];

  // 1. Best peak recovery / PR highlight
  let topHighlight = null;
  let totalDropSets = 0;
  let totalFailureSets = 0;
  let orderWarning = null;
  let seenIsolationMuscle = new Map();

  for (const ex of exercises) {
    const info = typeof getInfo === 'function' ? getInfo(ex.name) : null;
    const muscle = info?.muscle || 'Genel';
    const compound = isCompoundExercise(ex.name, info);
    if (!compound && !seenIsolationMuscle.has(muscle)) {
      seenIsolationMuscle.set(muscle, ex.name);
    } else if (compound && seenIsolationMuscle.has(muscle) && !orderWarning) {
      orderWarning = `${muscle} bölgesinde bileşik hareketi (${ex.name}), izolasyondan (${seenIsolationMuscle.get(muscle)}) önce yapmak taze güç üretimini artırır.`;
    }

    const core = getCoreWorkingSets(ex.sets);
    for (const s of ex.sets || []) {
      const st = normalizeSetType(s);
      if (st === 'drop') totalDropSets++;
      if (st === 'failure') totalFailureSets++;
    }
    if (!core.length) continue;
    const bestSet = core.reduce((b, c) => (est1RM(c.weight, c.reps) > est1RM(b.weight, b.reps) ? c : b), core[0]);
    const rm = est1RM(bestSet.weight, bestSet.reps);
    const peak = typeof getPeakPR === 'function' ? getPeakPR(ex.name, info) : info?.peakPR;
    const recov = computePeakRecovery(rm, peak);
    const score = recov ? recov.pct : rm;
    if (!topHighlight || score > topHighlight.score) {
      topHighlight = {
        name: ex.name,
        weight: bestSet.weight,
        reps: bestSet.reps,
        rm,
        pct: recov?.roundedPct || null,
        score,
      };
    }
  }

  if (topHighlight) {
    const pctTxt = topHighlight.pct ? ` (tüm zamanlar zirvesinin %${topHighlight.pct}'i)` : '';
    bullets.push(`Güç Vurgusu: ${topHighlight.name} hareketinde ${topHighlight.weight} kg × ${topHighlight.reps} (tahmini 1RM ${topHighlight.rm} kg)${pctTxt} ile seansın en güçlü çıktısı alındı.`);
  }

  // 2. Exercise ordering or intensity/drop-set observation
  if (orderWarning) {
    bullets.push(`Sıralama Notu: ${orderWarning}`);
  } else if (totalDropSets > 0 || totalFailureSets > 0) {
    const bits = [];
    if (totalDropSets > 0) bits.push(`${totalDropSets} drop set`);
    if (totalFailureSets > 0) bits.push(`${totalFailureSets} tükeniş seti`);
    bullets.push(`Yoğunluk & Toparlanma: ${bits.join(' ve ')} ile metabolik stres yüksek tutuldu; kas koruması için bol su/elektrolit ve günlük protein hedefini önceliklendir.`);
  } else {
    const dur = Number(workout?.durationMin) || 0;
    const totalSets = exercises.reduce((s, e) => s + (e.sets || []).filter((x) => normalizeSetType(x) !== 'warmup' && x.done !== false).length, 0);
    bullets.push(`Ritim & Kalite: ${dur} dakikada ${totalSets} temiz çalışma seti tamamlandı; bileşikten izolasyona geçiş temposu dengeli.`);
  }

  // 3. Cardio & Next session actionable calibration
  const cm = computeCardioMetrics(workout?.cardio);
  if (recommendations.length > 0) {
    const topRecs = recommendations.slice(0, 2).map((r) => `${r.exerciseName} → ${r.newWeight} kg`).join(', ');
    bullets.push(`Sonraki Seans Hedefi: Üst tekrar bandı tamamlandığı için bir sonraki döngüde ${topRecs} kalibrasyonuna geçmeye hazırsın.`);
  } else if (cm.hasAny) {
    const incTxt = cm.effectiveInclinePct > 0 ? ` (%${cm.effectiveInclinePct} efektif eğim)` : '';
    bullets.push(`Kardiyo Tamamlayıcısı: Ağırlık üstüne ${cm.durationMin ? `${cm.durationMin} dk ` : ''}${cm.distanceKm ? `${cm.distanceKm} km ` : ''}eğimli yürüyüş${incTxt} eklenerek eklem dostu yağ yakımı desteklendi.`);
  } else {
    bullets.push(`Sonraki Seans Hedefi: Mevcut çalışma ağırlıklarında her sete +1 kontrollü tekrar ekleyerek çift yönlü progresyonu sürdür.`);
  }

  return {
    source: 'offline-coach',
    headline: topHighlight?.pct && topHighlight.pct >= 95 ? 'Zirve Formuna Çok Yakın Seans!' : 'Kontrollü Güç & Kas Koruma Seansı',
    bullets,
  };
}

function sanitizeCoachOutput(headlineRaw, bulletsRaw, fallbackHeadline) {
  const headline = String(headlineRaw || fallbackHeadline || '').trim().slice(0, 90);
  if (containsForbiddenCoachText(headline)) return null;
  const bullets = (Array.isArray(bulletsRaw) ? bulletsRaw : [])
    .slice(0, 4)
    .map((b) => String(b || '').trim())
    .filter(Boolean);
  if (!bullets.length || bullets.some((b) => containsForbiddenCoachText(b))) return null;
  return { headline, bullets };
}

export async function generateSessionCoachAnalysis(
  workout,
  context = {},
  { workerUrl = '', pushApiKey = '', geminiApiKey = '' } = {}
) {
  const offlineFallback = buildOfflineCoachAnalysis(workout, context);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return offlineFallback;
  }

  const cleanGeminiKey = String(geminiApiKey || '').trim();
  const cleanPushKey = String(pushApiKey || '').trim();

  const summaryPayload = {
    name: workout?.name || 'Antrenman',
    date: workout?.date || '',
    durationMin: Number(workout?.durationMin) || 0,
    cardio: computeCardioMetrics(workout?.cardio),
    exercises: (workout?.exercises || []).map((ex) => {
      const info = typeof context.getInfo === 'function' ? context.getInfo(ex.name) : null;
      const peak = typeof context.getPeakPR === 'function' ? context.getPeakPR(ex.name, info) : info?.peakPR;
      const core = getCoreWorkingSets(ex.sets);
      const best = core.length
        ? core.reduce((b, c) => (est1RM(c.weight, c.reps) > est1RM(b.weight, b.reps) ? c : b), core[0])
        : null;
      const bestRM = best ? est1RM(best.weight, best.reps) : 0;
      const recov = computePeakRecovery(bestRM, peak);
      return {
        name: ex.name,
        muscle: info?.muscle || '',
        equipment: info?.equipment || '',
        rpe: ex.rpe || null,
        peakPct: recov?.roundedPct || null,
        sets: (ex.sets || []).map((s) => ({
          w: toNum(s.weight),
          r: toNum(s.reps),
          type: normalizeSetType(s),
        })),
      };
    }),
    recommendedTargets: (context.recommendations || []).map((r) => ({
      exercise: r.exerciseName,
      from: r.oldWeight,
      to: r.newWeight,
    })),
  };

  const systemRule = [
    'Sen Türkçe konuşan, kanıta dayalı ve motive edici bir kuvvet antrenmanı koçusun.',
    'KESİN KURAL: Squat türevleri ve vücut ağırlığı hareketleri (şınav, barfiks, dips, plank, lunge vb.) KESİNLİKLE önerme ve yanıtında bu yasak hareketlerin adını dahi geçirme! Sadece makine, kablo ve kontrollü dambıl odaklı öneri ver.',
    'Verilen seans JSON özetini analiz et ve SADECE şu JSON yapısında yanıt ver:',
    '{"headline": "kısa güçlü başlık (maks 7 kelime)", "bullets": ["1. Güç/PR değerlendirmesi", "2. Sıralama, hacim veya RPE gözlemi", "3. Sonraki seans için net kg/tekrar hedefi"]}',
  ].join('\n');

  try {
    if (cleanGeminiKey) {
      const res = await fetchJsonWithTimeout(GEMINI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanGeminiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemRule }],
          },
          contents: [
            {
              parts: [{ text: `SEANS VERİSİ:\n${JSON.stringify(summaryPayload)}` }],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      });
      if (res.ok) {
        const parsed = extractGeminiJsonText(res.json);
        const valid = parsed ? sanitizeCoachOutput(parsed.headline, parsed.bullets, offlineFallback.headline) : null;
        if (valid) {
          return {
            source: 'gemini-direct',
            ...valid,
          };
        }
      }
    } else if (workerUrl) {
      const headers = { 'Content-Type': 'application/json' };
      if (cleanPushKey) headers['X-Kadans-Key'] = cleanPushKey;
      const res = await fetchJsonWithTimeout(`${workerUrl.replace(/\/$/, '')}/ai/session-coach`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ session: summaryPayload }),
      });
      if (res.ok && res.json?.ok && Array.isArray(res.json?.data?.bullets)) {
        const valid = sanitizeCoachOutput(res.json.data.headline, res.json.data.bullets, offlineFallback.headline);
        if (valid) {
          return {
            source: 'worker',
            ...valid,
          };
        }
      }
    }
  } catch {
    // Gracefully degrade to deterministic offline coach
  }

  return offlineFallback;
}
