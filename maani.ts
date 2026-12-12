// معاني | MIT licensed on-device inference for our Arabic-English LSA index.
// The independently attributed source collections retain their own licenses.
import { gunzipSync, strFromU8 } from 'fflate';
import { bytes, duas, loadEnc, loadQuran, memo, norm, suras, verseMark } from './library';
import { quota } from './plan';
import { Saved, State } from './store';
import {
  current,
  direction,
  prayers,
  countdown,
  clockLabel,
  evening,
  gregorian,
  hijri,
  week,
} from './astronomy';

type Term = [string, number, number[]];
const model = memo(async () => {
  const data = gunzipSync(await bytes(require('../assets/library/maani.db')));
  const split = 4 + new DataView(data.buffer, data.byteOffset).getUint32(0, true);
  const { ids, terms, dim } = JSON.parse(strFromU8(data.subarray(4, split))) as {
    ids: string[];
    terms: Term[];
    dim: number;
  };
  const vectors = new Int8Array(data.buffer, data.byteOffset + split);
  const lookup = new Map(terms.map((term, i) => [term[0], i]));
  return { dim, ids, terms, vectors, lookup };
});
function root(w: string) {
  if (w.length > 4 && /^(وال|بال|كال|فال)/.test(w)) w = w.slice(3);
  else if (w.length > 3 && /^(ال|لل)/.test(w)) w = w.slice(2);
  if (w.length > 5 && /(ها|ون|ات|ين|هم|كم|نا)$/.test(w)) w = w.slice(0, -2);
  if (w.length > 4 && w.endsWith('ه')) w = w.slice(0, -1);
  return w;
}
export type Response = { body: string; links: Saved[]; to?: string; action?: string };
function quick(body: string, to: string, action: string): Response {
  return { body, links: [], to, action };
}
export function skill(text: string, p: State, day: number): Response | undefined {
  const q = norm(text);
  const time = current(p, day, Date.now());
  if (/القبله|qibla/.test(q) && !/تغيير|حديث|ايه/.test(q)) {
    const bearing = direction(p.city);
    return quick(
      `اتجاه القبلة في ${p.city[0]} هو ${bearing.deg.toFixed(1)}° باتجاه عقارب الساعة من الشمال الجغرافي، وتبعد مكة نحو ${bearing.km} كم.`,
      'Qibla',
      'فتح البوصلة'
    );
  }
  if (/(ختمه|اختم|ختم القران|وردي)/.test(q) && !/حديث|دعاء/.test(q)) {
    const goal = p.plan && quota(p.plan, day);
    return quick(
      goal
        ? goal.complete
          ? 'أتممت خطّتك. تقبّل الله تلاوتك.'
          : goal.checked
            ? 'أنجزت وِردك اليوم، بارك الله لك.'
            : `وِردك اليوم من صفحة ${goal.from} إلى صفحة ${goal.to}. موعد الختم ${gregorian(goal.deadline)}.`
        : 'حدّد موعد ختم القرآن وصفحة البداية، وسأوزّع الصفحات المتبقّية على أيامك تلقائيًا.',
      'Khatma',
      'ختمتي'
    );
  }
  if (/الثلث الاخير|منتصف الليل/.test(q) && !/حديث|دعاء/.test(q)) {
    const night = evening(p, Date.now() < time.times[0] ? day - 1 : day);
    return quick(
      `في ${p.city[0]}، منتصف الليل الساعة ${clockLabel(night.mid, p)} ويبدأ الثلث الأخير الساعة ${clockLabel(night.last, p)}. يُحسب الليل بين المغرب والفجر.`,
      'Schedule',
      'جدول الصلاة'
    );
  }
  if (
    /اذان|مواقيت|كم (الوقت|باقي)|الصلاه القادمه|وقت الصلاه|prayer time|next prayer|(?:متي|وقت).*(?:فجر|ظهر|عصر|مغرب|عشاء|شروق)/.test(
      q
    ) &&
    !/حديث|ايه|دعاء|اذكار/.test(q)
  ) {
    const k = prayers.findIndex((v) => q.includes(norm(v).replace(/^ال/, '')));
    const i = k === -1 ? time.next.i : k;
    const ms = k === -1 ? time.next.ms : time.times[i];
    const when = k < 0 ? (ms !== time.times[i] ? ' غدًا' : '') : ' اليوم';
    return quick(
      `${k < 0 ? 'الصلاة القادمة: ' : ''}${prayers[i]}${when} في ${p.city[0]} الساعة ${clockLabel(ms, p)}.${ms > Date.now() ? ` الوقت المتبقي ${countdown(ms - Date.now())}.` : ' انقضى الموعد اليوم.'}`,
      'Schedule',
      'جدول الصلاة'
    );
  }
  if (/التاريخ|هجري|اي يوم|تاريخ اليوم/.test(q))
    return quick(
      `اليوم ${week(day)}، ${hijri(day + p.hijriOffset)} الموافق ${gregorian(day)}.`,
      'Schedule',
      'فتح التقويم'
    );
  if (/^(السلام عليكم|مرحبا|اهلا|hello|hi|من انت)/.test(q))
    return quick(
      'أهلًا بك، أنا مساعد مِئذان. أساعِدك في العثور على آية أو حديث أو دعاء، وأحسب لك مواقيت الصلاة والقبلة. جرّب «حديث عن بر الوالدين».',
      'About',
      'كيف يعمل المساعد؟'
    );
  if (/هل يجوز|حرام|حلال|حكم |افتني|فتوي|يجوز لي/.test(q))
    return quick(
      'للفتوى أو الحكم على حالة شخصية، استفتِ أهل العلم أو دائرة الإفتاء في بلدك. يمكنني مساعدتك بالبحث في نصوص المكتبة دون إصدار أحكام.',
      'Ahadith',
      'استكشاف الأحاديث'
    );
}
async function scripture(query: string): Promise<Response | undefined> {
  const ref = query.match(/(?:^|\s)(\d{1,3})\s*[:：]\s*(\d{1,3})/);
  const kursi = query.includes('ايه الكرسي');
  const title = suras
    .slice()
    .sort((a, b) => b.title.length - a.title.length)
    .find(
      (a) =>
        query.includes(`سوره ${norm(a.title)}`) ||
        (a.title.length > 1 && query.includes(`${norm(a.title)} `) && /\d/.test(query))
    );
  const sura = kursi ? 2 : ref ? +ref[1] : title?.n;
  if (!sura) return;
  const verse = kursi ? 255 : ref ? +ref[2] : Number(query.match(/\d+/)?.[0] || 1);
  if (!suras[sura - 1] || verse < 1 || suras[sura - 1].count < verse)
    return { body: 'رقم السورة أو الآية خارج الفهرس، تحقّق من المرجع.', links: [] };
  const a = (await loadQuran())[sura - 1][verse - 1];
  const link = verseMark(sura, verse, a[0]);
  const edition = query.includes('الجلالين')
    ? 2
    : /انجليزي|english/.test(query)
      ? 3
      : /فرنسي|fran/.test(query)
        ? 4
        : 1;
  const body =
    !!title && !kursi && query.includes('سوره') && !/تفسير|شرح|\d/.test(query)
      ? `سورة ${title.title} ${title.type}، تبدأ في الصفحة ${title.page}. افتح الآية لمتابعة القراءة والاستماع.`
      : `${['', 'التفسير الميسّر', 'تفسير الجلالين', 'Saheeh International', 'Muhammad Hamidullah'][edition]} · ${link.title}\n${a[edition]}`;
  return { body, links: [link] };
}
export async function answer(text: string, endpoint: string): Promise<Response> {
  const q = norm(text);
  const direct = await scripture(q);
  if (direct) return direct;
  const preferred = /حديث|احاديث|hadith/.test(q)
    ? 'e'
    : /ايه|ايات|قران|سوره|تفسير|verse|quran/.test(q)
      ? 'q'
      : /دعاء|اذكار|ادعيه|ادعو|dua/.test(q)
        ? 'd'
        : '';
  const { dim, ids, terms, vectors, lookup } = await model();
  const words = q.match(/[ء-يa-z]{2,}/g) || [];
  const skip =
    'اريد عايز ممكن عن ادعيه فضل فوائد ايات قران سوره دعاء اشاره اذكر اذكرلي اخبرني اعطني ابحث اجد نص قل حديث احاديث ايه فسر شرح اذكار اجمل سبب معني اهميه كيف تفسير ابحثلي لي في حديثا افضل what about dua hadith verse show tell find quran give me';
  const omit = skip.split(' ').map(root);
  const keep = Array.from(new Set(words.map(root).filter((w) => lookup.has(w) && !omit.includes(w))));
  if (!keep.length)
    words
      .map(root)
      .filter((w) => lookup.has(w))
      .forEach((w) => keep.push(w));
  const vector = new Float32Array(dim),
    lexical = new Float32Array(ids.length),
    matched = new Uint8Array(ids.length);
  for (const word of keep) {
    const idx = lookup.get(word)!;
    const [, idf, hits] = terms[idx];
    const offset = (ids.length + idx) * dim;
    for (let j = 0; j < dim; j++) vector[j] += vectors[offset + j] * idf;
    for (const pair of hits) {
      const doc = Math.floor(pair / 1024);
      lexical[doc] += (pair % 1024) / 1023;
      matched[doc]++;
    }
  }
  const length = Math.sqrt(vector.reduce((n, v) => n + v * v, 0)) || 1;
  const scores: { id: string; value: number }[] = [];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (preferred && id[0] !== preferred) continue;
    let sim = 0;
    for (let j = 0; j < dim; j++) sim += vector[j] * vectors[i * dim + j];
    sim /= 146 * length;
    const value = 0.22 * sim + lexical[i] + matched[i] ** 1.5 * 0.105;
    if ((sim > 0.72 || matched[i] > 0) && value > 0.13) scores.push({ value, id });
  }
  if (!scores.length)
    return {
      body: 'لم أجد مرجعًا واضحًا في المكتبة. جرّب موضوعًا محددًا مثل «الصبر» أو «دعاء السفر».',
      links: [],
    };
  const seen = new Set<string>();
  const links: Saved[] = [];
  for (const { id } of scores.sort((a, b) => b.value - a.value).slice(0, 20)) {
    const [s, i] = id.slice(1).split(':').map(Number);
    let link: Saved;
    if (id[0] === 'd') {
      const topic = duas[s];
      link = { title: `${topic.title} · ${i + 1}`, body: topic.items[i].text, id };
    } else if (id[0] === 'q') {
      const verse = (await loadQuran())[s - 1][i - 1];
      link = verseMark(s, i, verse[0]);
    } else {
      const r = (await loadEnc()).rows.find((z) => z[0] === String(s))!;
      link = { title: `حديث ${s} · ${r[7]}`, body: r[1], id };
    }
    if (seen.has(link.body)) continue;
    seen.add(link.body);
    links.push(link);
    if (links.length >= 3) break;
  }
  const top = links[0];
  let body = 'أقرب النصوص إلى سؤالك في مكتبة مِئذان:';
  if (top.id[0] === 'q') {
    const [s, i] = top.id.slice(1).split(':').map(Number);
    const verse = (await loadQuran())[s - 1][i - 1];
    body = /[a-z]/i.test(text)
      ? `Saheeh International · ${s}:${i}\n${verse[3]}`
      : `من التفسير الميسّر · ${top.title}\n${verse[1]}`;
  }
  if (top.id[0] === 'e') {
    const r = (await loadEnc()).rows.find((z) => z[0] === top.id.slice(1))!;
    body = `من شرح الحديث · HadeethEnc.com v1.8.0\n${r[3]}`;
  }
  if (endpoint) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const result = await fetch(`${endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'qwen2.5:3b',
          stream: false,
          messages: [
            {
              role: 'system',
              content:
                'أجب بالعربية باختصار استنادا إلى المراجع التالية وحدها. لا تفت ولا تنسب أقوالا من عندك. إن لم يتوفر دليل قل لا أعلم. أشر لأرقام المراجع ولا تعد كتابة النصوص المقدسة.',
            },
            {
              role: 'user',
              content:
                text + '\n' + body + '\n' + links.map((a, i) => `${i + 1}. ${a.title}: ${a.body}`).join('\n'),
            },
          ],
        }),
      });
      const resultText = (await result.json()).message?.content;
      if (!resultText) throw Error();
      body = 'ملخّص آلي · Qwen 2.5\n' + resultText;
    } catch {
      body = 'تعذّر الاتصال بالنموذج الخارجي. هذه نتائج محلية.\n' + body;
    } finally {
      clearTimeout(timeout);
    }
  }
  return { body, links };
}


/**
 * Second, independent open-source model connector.
 * Runs against a user-owned llama.cpp server; no paid API key or hosted AI vendor is used.
 * The existing Maani retrieval engine and optional Ollama/Qwen 2.5 path remain unchanged.
 */
export async function answerOpenSource(
  question: string,
  endpoint: string,
  modelName: string,
  context: Response
): Promise<Response> {
  const base = endpoint.trim().replace(/\\/+$/, '');
  if (!base) throw new Error('OPEN_SOURCE_AI_ENDPOINT_MISSING');
  if (!/^https?:\\/\\//i.test(base)) throw new Error('OPEN_SOURCE_AI_ENDPOINT_INVALID');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const references = context.links
      .map((item, index) => `${index + 1}. ${item.title}: ${item.body}`)
      .join('\\n');
    const response = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: modelName.trim() || 'Qwen3-1.7B',
        temperature: 0.35,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content:
              'أنت مساعد مِئذان باللغة العربية. في الأسئلة الإسلامية استند حصراً إلى السياق والمراجع المقدمة، ولا تخترع آيات أو أحاديث أو أحكاماً. لا تصدر فتوى. إذا لم تكفِ المراجع فصرّح بذلك ووجّه المستخدم لأهل الاختصاص. ميّز بوضوح بين المعلومة العامة والنص المنقول.',
          },
          {
            role: 'user',
            content: `السؤال: ${question}\\n\\nنتيجة البحث المحلي في مكتبة مِئذان: ${context.body}\\n\\nالمراجع المتاحة:\\n${references || 'لا توجد مراجع مطابقة.'}`,
          },
        ],
      }),
    });
    if (!response.ok) throw new Error(`OPEN_SOURCE_AI_HTTP_${response.status}`);
    const payload = await response.json();
    const generated = payload?.choices?.[0]?.message?.content;
    if (typeof generated !== 'string' || !generated.trim()) {
      throw new Error('OPEN_SOURCE_AI_EMPTY_RESPONSE');
    }
    return {
      body: `مساعد مفتوح المصدر · ${modelName.trim() || 'Qwen3-1.7B'}\\n${generated.trim()}`,
      links: context.links,
      to: context.to,
      action: context.action,
    };
  } finally {
    clearTimeout(timeout);
  }
}
