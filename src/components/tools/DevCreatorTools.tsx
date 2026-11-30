import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, RefreshCw, Sparkles } from 'lucide-react';
import { explainCronExpression } from '../../lib/calculators';

export type DevToolSlug =
  | 'json-formatter-validator'
  | 'text-diff-checker'
  | 'regex-tester'
  | 'jwt-base64-decoder'
  | 'password-uuid-generator'
  | 'cron-expression-explainer'
  | 'markdown-table-word-counter'
  | 'utm-link-builder';

interface DevCreatorToolsProps {
  slug: DevToolSlug;
  lang: 'zh' | 'en';
}

function CopyBtn({ text, lang }: { text: string; lang: 'zh' | 'en' }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? (lang === 'zh' ? '已复制' : 'Copied') : lang === 'zh' ? '复制' : 'Copy'}
    </button>
  );
}

function decodeBase64UrlUtf8(part: string): string {
  const padded = part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function generateCryptoPassword(length: number): string {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-';
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => charset[n % charset.length]).join('');
}

export const DevCreatorTools: React.FC<DevCreatorToolsProps> = ({ slug, lang }) => {
  const isZh = lang === 'zh';

  // JSON
  const [jsonInput, setJsonInput] = useState(
    '{"product":"OmniKit Hub","pricing":{"free":true,"localPrivacy":true},"models":["DeepSeek-V3","Gemini-2.5-Flash"]}'
  );

  // Diff
  const [leftText, setLeftText] = useState('Plan A: Free Tier\nBandwidth: 100GB\nUpload: Server\nSpeed: 420ms');
  const [rightText, setRightText] = useState('Plan A: Free Forever\nBandwidth: Unlimited\nUpload: 100% Local\nSpeed: 28ms Edge');

  // Regex
  const [regexPattern, setRegexPattern] = useState('https?://[\\w.-]+(?:/[\\w./?%&=-]*)?');
  const [regexFlags, setRegexFlags] = useState('gi');
  const [regexSample, setRegexSample] = useState(
    'Visit https://snapcraftkit.com for branded QR codes, or https://github.com/hope116285-hub for builds.'
  );

  // JWT / Base64
  const [jwtMode, setJwtMode] = useState<'jwt' | 'b64encode' | 'b64decode'>('jwt');
  const [jwtInput, setJwtInput] = useState(
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJvbW5pa2l0X3VzZXIiLCJwbGFuIjoicHJvIiwiaWF0IjoxNzMzMDAwMDAwfQ.signature_demo'
  );

  // Password & UUID
  const [pwLength, setPwLength] = useState(20);
  const [passwords, setPasswords] = useState<string[]>(() => [generateCryptoPassword(20), generateCryptoPassword(20)]);
  const [uuids, setUuids] = useState<string[]>(() => Array.from({ length: 4 }, () => crypto.randomUUID()));

  // Cron
  const [cronInput, setCronInput] = useState('0 */2 * * *');

  // Markdown + Word counter
  const [mdText, setMdText] = useState('OmniKit Hub 100% 本地工具站：无上传隐私泄露风险，助你高效做图、算账与开发。');
  const [mdCols, setMdCols] = useState(3);
  const [mdRows, setMdRows] = useState(3);

  // UTM builder
  const [utmBase, setUtmBase] = useState('https://snapcraftkit.com');
  const [utmSource, setUtmSource] = useState('xiaohongshu');
  const [utmMedium, setUtmMedium] = useState('social');
  const [utmCampaign, setUtmCampaign] = useState('launch_2026');
  const [utmContent, setUtmContent] = useState('bio_card');

  const jsonResult = useMemo(() => {
    try {
      const parsed = JSON.parse(jsonInput);
      return { ok: true as const, pretty: JSON.stringify(parsed, null, 2), compact: JSON.stringify(parsed) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [jsonInput]);

  const diffRows = useMemo(() => {
    const a = leftText.split('\n');
    const b = rightText.split('\n');
    const len = Math.max(a.length, b.length);
    return Array.from({ length: len }, (_, i) => {
      const l = a[i] ?? '';
      const r = b[i] ?? '';
      return { line: i + 1, l, r, same: l === r };
    });
  }, [leftText, rightText]);

  const regexMatches = useMemo(() => {
    try {
      const re = new RegExp(regexPattern, regexFlags.includes('g') ? regexFlags : `${regexFlags}g`);
      return { ok: true as const, list: Array.from(regexSample.matchAll(re)).map((m) => m[0]) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Invalid RegExp', list: [] as string[] };
    }
  }, [regexPattern, regexFlags, regexSample]);

  const utmBuiltUrl = useMemo(() => {
    try {
      const u = new URL(utmBase.trim() || 'https://snapcraftkit.com');
      if (utmSource) u.searchParams.set('utm_source', utmSource.trim());
      if (utmMedium) u.searchParams.set('utm_medium', utmMedium.trim());
      if (utmCampaign) u.searchParams.set('utm_campaign', utmCampaign.trim());
      if (utmContent) u.searchParams.set('utm_content', utmContent.trim());
      return u.toString();
    } catch {
      return isZh ? '请输入合法的 https:// 网址' : 'Enter a valid https:// URL';
    }
  }, [utmBase, utmSource, utmMedium, utmCampaign, utmContent, isZh]);

  if (slug === 'json-formatter-validator') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => jsonResult.ok && setJsonInput(jsonResult.pretty)}
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {isZh ? '美化缩进 (2 空格)' : 'Beautify (2 spaces)'}
            </button>
            <button
              type="button"
              onClick={() => jsonResult.ok && setJsonInput(jsonResult.compact)}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {isZh ? '压缩单行 (Minify)' : 'Minify'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!jsonResult.ok) return;
                const parsed = JSON.parse(jsonInput);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                  const sorted = Object.fromEntries(Object.keys(parsed).sort().map((k) => [k, parsed[k]]));
                  setJsonInput(JSON.stringify(sorted, null, 2));
                }
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {isZh ? '按 Key 字母排序' : 'Sort Top Keys'}
            </button>
          </div>
          <CopyBtn text={jsonResult.ok ? jsonResult.pretty : jsonInput} lang={lang} />
        </div>

        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          rows={11}
          spellCheck={false}
          className="w-full rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-emerald-200 focus:border-blue-500 focus:outline-none"
        />

        <div className={`rounded-xl px-3.5 py-2 text-xs font-medium ${jsonResult.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {jsonResult.ok ? (isZh ? 'JSON 语法校验通过 ✓' : 'Valid JSON ✓') : jsonResult.error}
        </div>
      </div>
    );
  }

  if (slug === 'text-diff-checker') {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{isZh ? '左侧原文 (Before)' : 'Original (Before)'}</label>
            <textarea
              rows={6}
              value={leftText}
              onChange={(e) => setLeftText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{isZh ? '右侧新稿 (After)' : 'Modified (After)'}</label>
            <textarea
              rows={6}
              value={rightText}
              onChange={(e) => setRightText(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 font-mono text-xs">
          {diffRows.map((row) => (
            <div key={row.line} className={`grid grid-cols-12 border-b border-slate-100 ${row.same ? '' : 'bg-amber-50/70'}`}>
              <div className="col-span-1 border-r border-slate-100 bg-slate-50 py-1.5 text-center text-slate-400">{row.line}</div>
              <div className={`col-span-5 px-3 py-1.5 ${row.same ? 'text-slate-600' : 'bg-rose-50/70 text-rose-800'}`}>{row.l || '∅'}</div>
              <div className={`col-span-6 border-l border-slate-100 px-3 py-1.5 ${row.same ? 'text-slate-600' : 'bg-emerald-50/70 text-emerald-800'}`}>
                {row.r || '∅'}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slug === 'regex-tester') {
    const presets = [
      { label: 'URL', p: 'https?://[\\w.-]+(?:/[\\w./?%&=-]*)?' },
      { label: 'Email', p: '[\\w.+-]+@[\\w-]+\\.[\\w.-]+' },
      { label: isZh ? '中文字符' : 'CJK', p: '[\\u4e00-\\u9fff]+' },
      { label: isZh ? '中国手机号' : 'CN Phone', p: '1[3-9]\\d{9}' },
    ];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {presets.map((pr) => (
            <button
              key={pr.label}
              type="button"
              onClick={() => setRegexPattern(pr.p)}
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
            >
              {pr.label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            value={regexPattern}
            onChange={(e) => setRegexPattern(e.target.value)}
            placeholder="RegExp pattern"
            className="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
          />
          <input
            value={regexFlags}
            onChange={(e) => setRegexFlags(e.target.value)}
            placeholder="flags (gi)"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
          />
        </div>
        <textarea
          rows={5}
          value={regexSample}
          onChange={(e) => setRegexSample(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-800"
        />
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="mb-2 text-xs font-semibold text-slate-600">
            {regexMatches.ok ? `${isZh ? '命中结果' : 'Matches'} (${regexMatches.list.length})` : regexMatches.error}
          </div>
          <div className="flex flex-wrap gap-2">
            {regexMatches.list.map((m, idx) => (
              <span key={`${m}-${idx}`} className="rounded-lg bg-blue-100 px-2.5 py-1 font-mono text-xs font-semibold text-blue-800">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'jwt-base64-decoder') {
    let output = '';
    try {
      if (jwtMode === 'jwt') {
        const parts = jwtInput.trim().split('.');
        if (parts.length < 2) throw new Error('Invalid JWT structure');
        const header = JSON.parse(decodeBase64UrlUtf8(parts[0]));
        const payload = JSON.parse(decodeBase64UrlUtf8(parts[1]));
        output = JSON.stringify({ header, payload }, null, 2);
      } else if (jwtMode === 'b64encode') {
        const bytes = new TextEncoder().encode(jwtInput);
        output = btoa(String.fromCharCode(...bytes));
      } else {
        output = decodeBase64UrlUtf8(jwtInput.trim());
      }
    } catch (e) {
      output = `Error: ${e instanceof Error ? e.message : 'Decode failed'}`;
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {([
            ['jwt', isZh ? 'JWT 本地解码' : 'JWT Decode'],
            ['b64encode', isZh ? 'UTF-8 → Base64' : 'Base64 Encode'],
            ['b64decode', isZh ? 'Base64 → UTF-8' : 'Base64 Decode'],
          ] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setJwtMode(mode)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                jwtMode === mode ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          rows={4}
          value={jwtInput}
          onChange={(e) => setJwtInput(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800"
        />
        <div className="relative rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-cyan-200">
          <div className="absolute right-3 top-3">
            <CopyBtn text={output} lang={lang} />
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap pr-16">{output}</pre>
        </div>
      </div>
    );
  }

  if (slug === 'password-uuid-generator') {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white/85 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">{isZh ? `密码长度: ${pwLength}` : `Password Length: ${pwLength}`}</span>
              <input type="range" min={10} max={48} value={pwLength} onChange={(e) => setPwLength(Number(e.target.value))} className="accent-blue-600" />
            </div>
            <button
              type="button"
              onClick={() => setPasswords([generateCryptoPassword(pwLength), generateCryptoPassword(pwLength)])}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isZh ? 'Web Crypto 重新生成' : 'Regenerate Passwords'}
            </button>
          </div>
          <div className="space-y-2">
            {passwords.map((pw, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-900">
                <span className="truncate">{pw}</span>
                <CopyBtn text={pw} lang={lang} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/85 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">UUID v4 (crypto.randomUUID)</span>
            <button
              type="button"
              onClick={() => setUuids(Array.from({ length: 4 }, () => crypto.randomUUID()))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isZh ? '生成 4 个 UUID' : 'Batch 4 UUIDs'}
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {uuids.map((u) => (
              <div key={u} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
                <span className="truncate">{u}</span>
                <CopyBtn text={u} lang={lang} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'cron-expression-explainer') {
    const presets = [
      { label: isZh ? '每 2 小时' : 'Every 2h', expr: '0 */2 * * *' },
      { label: isZh ? '工作日早 9 点' : 'Weekdays 9am', expr: '0 9 * * 1-5' },
      { label: isZh ? '每 15 分钟' : 'Every 15m', expr: '*/15 * * * *' },
      { label: isZh ? '每天凌晨 3:30' : 'Daily 3:30am', expr: '30 3 * * *' },
    ];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.expr}
              type="button"
              onClick={() => setCronInput(p.expr)}
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
            >
              {p.label} ({p.expr})
            </button>
          ))}
        </div>
        <input
          value={cronInput}
          onChange={(e) => setCronInput(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-mono text-lg font-bold text-slate-900"
        />
        <div className="rounded-2xl border border-blue-200 bg-blue-50/75 p-4 text-sm font-semibold text-blue-900">
          {explainCronExpression(cronInput, lang)}
        </div>
      </div>
    );
  }

  if (slug === 'markdown-table-word-counter') {
    const mdTable = [
      `| ${Array.from({ length: mdCols }, (_, c) => `Col ${c + 1}`).join(' | ')} |`,
      `| ${Array.from({ length: mdCols }, () => '---').join(' | ')} |`,
      ...Array.from({ length: mdRows }, (_, r) => `| ${Array.from({ length: mdCols }, (_, c) => `R${r + 1}C${c + 1}`).join(' | ')} |`),
    ].join('\n');

    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between text-xs text-slate-600">
            <span className="font-semibold">{isZh ? '文案字符 / SEO 标题实时检测' : 'Text & SEO Length Meter'}</span>
            <span className="font-mono font-bold text-blue-600">
              {mdText.length} chars · X/280 ({280 - mdText.length}) · SEO Title/60 ({mdText.length}/60)
            </span>
          </div>
          <textarea
            rows={4}
            value={mdText}
            onChange={(e) => setMdText(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-800"
          />
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-700">
              <span>{isZh ? 'Markdown 表格生成器:' : 'Markdown Table:'}</span>
              <label>
                {isZh ? '列' : 'Cols'}{' '}
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={mdCols}
                  onChange={(e) => setMdCols(Math.min(8, Math.max(2, Number(e.target.value) || 2)))}
                  className="w-14 rounded-lg border border-slate-200 px-2 py-1"
                />
              </label>
              <label>
                {isZh ? '行' : 'Rows'}{' '}
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={mdRows}
                  onChange={(e) => setMdRows(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
                  className="w-14 rounded-lg border border-slate-200 px-2 py-1"
                />
              </label>
            </div>
            <CopyBtn text={mdTable} lang={lang} />
          </div>
          <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-200">{mdTable}</pre>
        </div>
      </div>
    );
  }

  // Default: utm-link-builder
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-600">{isZh ? '落地页网址 (Destination URL)' : 'Destination URL'}</label>
          <input value={utmBase} onChange={(e) => setUtmBase(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" />
        </div>
        {[
          { label: 'utm_source', val: utmSource, set: setUtmSource },
          { label: 'utm_medium', val: utmMedium, set: setUtmMedium },
          { label: 'utm_campaign', val: utmCampaign, set: setUtmCampaign },
          { label: 'utm_content', val: utmContent, set: setUtmContent },
        ].map((f) => (
          <div key={f.label}>
            <label className="mb-1 block font-mono text-xs font-semibold text-slate-600">{f.label}</label>
            <input value={f.val} onChange={(e) => f.set(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs" />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/75 p-4">
        <div className="min-w-0 flex-1 break-all font-mono text-xs font-semibold text-blue-900">{utmBuiltUrl}</div>
        <div className="flex flex-wrap gap-2">
          <CopyBtn text={utmBuiltUrl} lang={lang} />
          <a
            href="https://snapcraftkit.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            {isZh ? '用 SnapCraft 生成品牌二维码海报' : 'Make Branded QR in SnapCraft'}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
