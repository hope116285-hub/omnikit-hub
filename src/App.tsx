import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  FileText,
  Flame,
  Image as ImageIcon,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { AmbientField } from './components/AmbientField';
import { ImageTools, type ImageToolSlug } from './components/tools/ImageTools';
import { PdfTools, type PdfToolSlug } from './components/tools/PdfTools';
import { AiCalculators, type AiToolSlug } from './components/tools/AiCalculators';
import { DevCreatorTools, type DevToolSlug } from './components/tools/DevCreatorTools';
import { TOOLS_CATALOG, getToolBySlug, type ToolCatalogEntry, type ToolCategory } from './data/toolsCatalog';

gsap.registerPlugin(useGSAP);

type FilterCategory = 'all' | ToolCategory;

const DEFAULT_SLUG = 'ai-api-pricing-calculator';

function resolveSlugFromPath(): string {
  if (typeof window === 'undefined') return DEFAULT_SLUG;
  const match = window.location.pathname.match(/^\/t\/([a-z0-9-]+)\/?$/i);
  if (match && getToolBySlug(match[1])) {
    return match[1];
  }
  return DEFAULT_SLUG;
}

const CATEGORY_TABS: Array<{ id: FilterCategory; labelZh: string; labelEn: string }> = [
  { id: 'all', labelZh: '全部工具', labelEn: 'All Tools' },
  { id: 'image', labelZh: '图片处理', labelEn: 'Image' },
  { id: 'pdf', labelZh: 'PDF 文档', labelEn: 'PDF' },
  { id: 'ai', labelZh: 'AI 与算账', labelEn: 'AI & ROI' },
  { id: 'dev', labelZh: '开发与运营', labelEn: 'Dev & Ops' },
];

function CategoryIcon({ cat, className = 'h-4 w-4' }: { cat: ToolCategory; className?: string }) {
  if (cat === 'image') return <ImageIcon className={className} />;
  if (cat === 'pdf') return <FileText className={className} />;
  if (cat === 'ai') return <Cpu className={className} />;
  return <Terminal className={className} />;
}

export function App() {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  const [activeSlug, setActiveSlug] = useState<string>(resolveSlugFromPath);
  const [category, setCategory] = useState<FilterCategory>('all');
  const [query, setQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const pageRef = useRef<HTMLDivElement>(null);
  const tabBarRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  function trackHubEvent(eventName: string, meta?: Record<string, string>) {
    if (typeof window === 'undefined') return;
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return;
    try {
      void fetch('https://snapcraftkit.com/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventName, meta }),
        keepalive: true,
      });
    } catch {
      // Non-blocking telemetry
    }
  }

  const isZh = lang === 'zh';
  const activeTool: ToolCatalogEntry = useMemo(
    () => getToolBySlug(activeSlug) ?? TOOLS_CATALOG[0],
    [activeSlug]
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS_CATALOG.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.nameZh.toLowerCase().includes(q) ||
        tool.nameEn.toLowerCase().includes(q) ||
        tool.shortZh.toLowerCase().includes(q) ||
        tool.shortEn.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPop = () => setActiveSlug(resolveSlugFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Cmd+K / Ctrl+K shortcut for fast search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Keep document title crisp when tool switches & record anonymous hub view
  useEffect(() => {
    document.title = activeTool.seoTitle;
    trackHubEvent('omnikit_view', { slug: activeTool.slug });
  }, [activeTool]);

  // GSAP subtle entrance & reduced-motion guard
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.omni-hero-reveal', {
          y: 16,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });
      });
    },
    { scope: pageRef }
  );

  // Smooth GSAP sliding pill for category filter tabs
  useGSAP(
    () => {
      const bar = tabBarRef.current;
      const pill = pillRef.current;
      if (!bar || !pill) return;
      const activeBtn = bar.querySelector<HTMLButtonElement>(`[data-cat="${category}"]`);
      if (!activeBtn) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(pill, {
          x: activeBtn.offsetLeft,
          width: activeBtn.offsetWidth,
          autoAlpha: 1,
        });
      });
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to(pill, {
          x: activeBtn.offsetLeft,
          width: activeBtn.offsetWidth,
          autoAlpha: 1,
          duration: 0.32,
          ease: 'power3.out',
        });
      });
    },
    { scope: tabBarRef, dependencies: [category, lang] }
  );

  function selectTool(slug: string, scrollTop = false) {
    setActiveSlug(slug);
    const targetPath = `/t/${slug}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    if (scrollTop && workspaceRef.current) {
      workspaceRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div ref={pageRef} className="relative min-h-screen overflow-x-hidden bg-slate-50/70 text-slate-900">
      <AmbientField />

      {/* Minimalist Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.history.pushState({}, '', '/');
              setActiveSlug(DEFAULT_SLUG);
              setCategory('all');
              setQuery('');
            }}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-sm shadow-blue-600/25">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-slate-950">OmniKit Hub</span>
                <span className="hidden rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 sm:inline-block">
                  18 TOOLS
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {isZh ? '100% 浏览器本地极速工作站 · 零上传' : 'Zero-Upload Privacy Utility Hub'}
              </p>
            </div>
          </a>

          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isZh ? '搜索图片压缩、PDF合并、Token计算... (⌘K)' : 'Search Image, PDF, Token, JSON... (⌘K)'}
              className="w-full rounded-full border border-slate-200/90 bg-slate-50/90 py-1.5 pl-9 pr-4 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'zh' ? 'en' : 'zh'))}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {isZh ? 'EN' : '中文'}
            </button>
            <a
              href="https://snapcraftkit.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-slate-950 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">{isZh ? 'SnapCraft 专业工作台' : 'SnapCraft Studio'}</span>
              <span className="sm:hidden">SnapCraft</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-7 sm:px-6">
        {/* Focused Compact Hero + Category Selector */}
        <section className="mb-7 space-y-5 text-center">
          <div className="omni-hero-reveal inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/85 px-3.5 py-1 text-xs font-semibold text-blue-700 shadow-xs backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            {isZh
              ? '免注册 · 零文件上传 · 本地 WebAssembly & Canvas 秒级处理'
              : 'No Sign-Up · 100% Browser-Local · Instant WebAssembly & Canvas'}
          </div>

          <h1 className="omni-hero-reveal mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            {isZh ? '高频效率工具聚合站' : 'Fast Browser Tools & AI Calculators'}
          </h1>
          <p className="omni-hero-reveal mx-auto max-w-2xl text-sm text-slate-600 sm:text-base">
            {isZh
              ? '覆盖图片批量压缩转码、PDF 合并拆分、DeepSeek/Gemini/GPT API 成本估算与开发者调试，打开即用。'
              : 'Batch image optimization, client-side PDF surgery, 2026 LLM cost estimators, and essential developer utilities in one clean tab.'}
          </p>

          {/* Mobile Search Input */}
          <div className="omni-hero-reveal relative mx-auto max-w-md md:hidden">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isZh ? '搜索工具（如：压缩、PDF、Token、JSON）' : 'Filter 18 tools...'}
              className="w-full rounded-full border border-slate-200 bg-white/95 py-2.5 pl-10 pr-4 text-xs shadow-xs"
            />
          </div>

          {/* GSAP Gliding Category Pill Tabs */}
          <div className="omni-hero-reveal flex justify-center">
            <div
              ref={tabBarRef}
              className="relative inline-flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/85 p-1.5 shadow-sm backdrop-blur"
            >
              <div
                ref={pillRef}
                className="pointer-events-none absolute left-0 top-1.5 h-[calc(100%-12px)] rounded-xl bg-slate-950 shadow-sm opacity-0"
              />
              {CATEGORY_TABS.map((tab) => {
                const count =
                  tab.id === 'all'
                    ? TOOLS_CATALOG.length
                    : TOOLS_CATALOG.filter((t) => t.category === tab.id).length;
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-cat={tab.id}
                    onClick={() => setCategory(tab.id)}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active ? 'text-white' : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <span>{isZh ? tab.labelZh : tab.labelEn}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Active Interactive Workspace */}
        <section
          ref={workspaceRef}
          className="mb-10 rounded-3xl border border-slate-200/85 bg-white/88 p-5 shadow-xl shadow-blue-950/5 backdrop-blur-xl sm:p-7"
        >
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  <CategoryIcon cat={activeTool.category} className="h-3.5 w-3.5" />
                  {activeTool.category.toUpperCase()}
                </span>
                {activeTool.hot && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                    <Flame className="h-3 w-3" />
                    HOT
                  </span>
                )}
                <span className="font-mono text-[11px] text-slate-400">/t/{activeTool.slug}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
                {isZh ? activeTool.nameZh : activeTool.nameEn}
              </h2>
              <p className="text-xs text-slate-600 sm:text-sm">
                {isZh ? activeTool.shortZh : activeTool.shortEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const shareUrl = `https://tools.snapcraftkit.com/t/${activeTool.slug}`;
                  void navigator.clipboard.writeText(shareUrl);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1600);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? (isZh ? '已复制工具直达链接' : 'Link Copied') : isZh ? '分享此工具链接' : 'Share Tool'}</span>
              </button>
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-2 text-[11px] font-medium text-emerald-800">
                <Zap className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{isZh ? '全部运算在本机浏览器完成，文件不离开设备' : 'Executed locally in RAM — files never touch a server'}</span>
              </div>
            </div>
          </div>

          {activeTool.category === 'image' && (
            <ImageTools slug={activeTool.slug as ImageToolSlug} lang={lang} />
          )}
          {activeTool.category === 'pdf' && (
            <PdfTools slug={activeTool.slug as PdfToolSlug} lang={lang} />
          )}
          {activeTool.category === 'ai' && (
            <AiCalculators slug={activeTool.slug as AiToolSlug} lang={lang} />
          )}
          {activeTool.category === 'dev' && (
            <DevCreatorTools slug={activeTool.slug as DevToolSlug} lang={lang} />
          )}

          {/* Tool FAQ + Clean Cross-Link to SnapCraftKit.com */}
          <div className="mt-7 grid gap-4 border-t border-slate-100 pt-5 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 lg:col-span-7">
              <div className="text-xs font-bold text-slate-800">
                FAQ · {isZh ? activeTool.faqZh.q : activeTool.faqEn.q}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {isZh ? activeTool.faqZh.a : activeTool.faqEn.a}
              </p>
            </div>

            <a
              href="https://snapcraftkit.com?utm_source=omnikit_hub&utm_medium=referral"
              onClick={() => trackHubEvent('omnikit_cta_click', { slug: activeTool.slug, slot: 'workspace_banner' })}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center justify-between gap-4 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-4 text-white shadow-sm transition hover:-translate-y-0.5 lg:col-span-5"
            >
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                  <Sparkles className="h-3 w-3" />
                  {isZh ? '姐妹旗舰工作台' : 'Sister Studio'}
                </div>
                <div className="mt-1.5 text-sm font-bold">
                  {isZh ? '需要高级截图套壳、品牌二维码海报或在线收款报价单？' : 'Need Studio Mockups, Branded QR Cards & Client Quote Portals?'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  snapcraftkit.com · {isZh ? '免费试用 · 一键高清导出' : 'Instant Pro Studio & QuoteChase'}
                </div>
              </div>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-cyan-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </section>

        {/* Full 18-Tool Directory Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-950">
              {isZh ? `全部高频实用工具 (${filteredTools.length})` : `Explore All Utilities (${filteredTools.length})`}
            </h3>
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {isZh ? '清除搜索筛选' : 'Reset search'}
              </button>
            )}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => {
              const selected = tool.slug === activeTool.slug;
              return (
                <a
                  key={tool.slug}
                  href={`/t/${tool.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    selectTool(tool.slug, true);
                  }}
                  className={`group flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                    selected
                      ? 'border-blue-500 bg-blue-50/70 shadow-md shadow-blue-900/5'
                      : 'border-slate-200/85 bg-white/85 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md'
                  }`}
                >
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                          selected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-700'
                        }`}
                      >
                        <CategoryIcon cat={tool.category} className="h-3.5 w-3.5" />
                        {tool.category.toUpperCase()}
                      </span>
                      {tool.hot && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100/80 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                          <Flame className="h-3 w-3" />
                          HOT
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {isZh ? tool.nameZh : tool.nameEn}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {isZh ? tool.shortZh : tool.shortEn}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-400">
                    <span className="truncate font-mono">/t/{tool.slug}</span>
                    <span className="font-semibold text-blue-600 group-hover:translate-x-0.5 transition">
                      {isZh ? '立即使用 →' : 'Open →'}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-200/80 bg-white/80 py-6 text-center text-xs text-slate-500 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>
            OmniKit Hub · {isZh ? '100% 本地隐私优先静态站点 · $0 广告侵入' : '100% Local Privacy-First Static Web Hub'}
          </span>
          <div className="flex items-center gap-4">
            <a href="/sitemap.xml" className="hover:text-blue-600">sitemap.xml</a>
            <a href="/llms.txt" className="hover:text-blue-600">llms.txt</a>
            <a href="https://snapcraftkit.com" target="_blank" rel="noreferrer" className="font-semibold text-blue-600 hover:underline">
              SnapCraftKit.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
