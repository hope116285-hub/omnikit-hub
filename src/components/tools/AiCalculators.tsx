import React, { useMemo, useState } from 'react';
import { BarChart3, Calculator, Coins, Sparkles, TrendingUp } from 'lucide-react';
import {
  LLM_MODEL_RATES,
  estimateMonthlyLlmCostUsd,
  estimateTokensFromText,
  projectSaasCompounding,
} from '../../lib/calculators';

export type AiToolSlug =
  | 'ai-api-pricing-calculator'
  | 'ai-token-counter'
  | 'saas-compound-roi-calculator';

interface AiCalculatorsProps {
  slug: AiToolSlug;
  lang: 'zh' | 'en';
}

const SAMPLE_PROMPT = `System: You are an expert SaaS pricing & conversion copywriter.
User: Please analyze our onboarding flow for SnapCraft Studio and OmniKit Hub:
1. Keep static SEO landing pages ultra-fast on Cloudflare Pages.
2. Convert free tool users into Pro studio buyers without intrusive popups.
中文补充：请给出 3 条可量化的留存优化建议，并输出 JSON 结构。`;

export const AiCalculators: React.FC<AiCalculatorsProps> = ({ slug, lang }) => {
  const isZh = lang === 'zh';

  // AI API pricing state
  const [dailyRequests, setDailyRequests] = useState(2500);
  const [avgInputTokens, setAvgInputTokens] = useState(1400);
  const [avgOutputTokens, setAvgOutputTokens] = useState(450);
  const [showRmb, setShowRmb] = useState(isZh);
  const fxRate = 7.25;

  // Token counter state
  const [promptText, setPromptText] = useState(SAMPLE_PROMPT);

  // SaaS Compound ROI state
  const [startingCustomers, setStartingCustomers] = useState(15);
  const [newPerMonth, setNewPerMonth] = useState(25);
  const [churnPct, setChurnPct] = useState(4.5);
  const [arpuUsd, setArpuUsd] = useState(19);
  const [months, setMonths] = useState(12);

  const pricingRows = useMemo(() => {
    const computed = LLM_MODEL_RATES.map((rate) => {
      const est = estimateMonthlyLlmCostUsd({ dailyRequests, avgInputTokens, avgOutputTokens, rate });
      return { rate, ...est };
    }).sort((a, b) => a.monthlyCostUsd - b.monthlyCostUsd);
    const maxUsd = Math.max(0.01, computed[computed.length - 1]?.monthlyCostUsd ?? 1);
    return computed.map((row) => ({ ...row, pctOfMax: Math.round((row.monthlyCostUsd / maxUsd) * 100) }));
  }, [dailyRequests, avgInputTokens, avgOutputTokens]);

  const tokenStats = useMemo(() => estimateTokensFromText(promptText), [promptText]);

  const compoundRows = useMemo(
    () =>
      projectSaasCompounding({
        startingCustomers,
        newCustomersPerMonth: newPerMonth,
        monthlyChurnPct: churnPct,
        arpuUsd,
        months,
      }),
    [startingCustomers, newPerMonth, churnPct, arpuUsd, months]
  );

  if (slug === 'ai-token-counter') {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: isZh ? '预估 Tokens' : 'Est. Tokens', val: tokenStats.estimatedTokens.toLocaleString(), accent: true },
            { label: isZh ? '总字符数' : 'Characters', val: tokenStats.chars.toLocaleString() },
            { label: isZh ? '中文汉字/标点' : 'CJK Chars', val: tokenStats.cjkChars.toLocaleString() },
            { label: isZh ? '英文单词' : 'EN Words', val: tokenStats.englishWords.toLocaleString() },
            { label: isZh ? '总行数' : 'Lines', val: tokenStats.lines.toLocaleString() },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border p-3.5 ${
                stat.accent ? 'border-blue-200 bg-blue-50/75' : 'border-slate-200/80 bg-white/85'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500">{stat.label}</div>
              <div className={`mt-1 font-mono text-xl font-bold ${stat.accent ? 'text-blue-700' : 'text-slate-900'}`}>
                {stat.val}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isZh ? '粘贴中英文混合 Prompt 或上下文文档（本地实时测算）' : 'Paste prompt or context text (live browser estimation)'}</span>
            <div className="flex gap-3">
              <button type="button" onClick={() => setPromptText(SAMPLE_PROMPT)} className="text-blue-600 hover:underline">
                {isZh ? '加载示例' : 'Load Sample'}
              </button>
              <button type="button" onClick={() => setPromptText('')} className="text-slate-400 hover:text-rose-600">
                {isZh ? '清空' : 'Clear'}
              </button>
            </div>
          </div>
          <textarea
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            rows={7}
            className="w-full rounded-2xl border border-slate-200 bg-white/95 p-4 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LLM_MODEL_RATES.slice(0, 4).map((m) => {
            const per1kCallsUsd = ((tokenStats.estimatedTokens * 1000) / 1_000_000) * m.inputPer1MUsd;
            return (
              <div key={m.id} className="rounded-xl border border-slate-200 bg-white/80 p-3">
                <div className="text-xs font-semibold text-slate-800">{m.model}</div>
                <div className="mt-1 font-mono text-sm font-bold text-blue-600">
                  ${per1kCallsUsd.toFixed(4)} <span className="text-[11px] font-normal text-slate-500">/ 1K 输入调用</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (slug === 'saas-compound-roi-calculator') {
    const finalRow = compoundRows[compoundRows.length - 1];
    const maxMrr = Math.max(1, ...compoundRows.map((r) => r.mrrUsd));

    return (
      <div className="space-y-5">
        <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: isZh ? '初始付费客户' : 'Start Customers', val: startingCustomers, set: setStartingCustomers, min: 0, step: 1 },
            { label: isZh ? '每月新增付费' : 'New / Month', val: newPerMonth, set: setNewPerMonth, min: 0, step: 1 },
            { label: isZh ? '月流失率 (%)' : 'Monthly Churn %', val: churnPct, set: setChurnPct, min: 0, step: 0.5 },
            { label: isZh ? '客单价 ARPU ($)' : 'ARPU ($/mo)', val: arpuUsd, set: setArpuUsd, min: 1, step: 1 },
            { label: isZh ? '推演月数' : 'Months', val: months, set: setMonths, min: 3, step: 1 },
          ].map((ctrl) => (
            <div key={ctrl.label}>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">{ctrl.label}</label>
              <input
                type="number"
                min={ctrl.min}
                max={ctrl.label.includes('Months') || ctrl.label.includes('月数') ? 36 : undefined}
                step={ctrl.step}
                value={ctrl.val}
                onChange={(e) => ctrl.set(Math.max(ctrl.min, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          ))}
        </div>

        {finalRow && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/75 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700">
                <TrendingUp className="h-4 w-4" />
                {isZh ? `第 ${finalRow.month} 个月稳定 MRR` : `Month ${finalRow.month} MRR`}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900">
                ${finalRow.mrrUsd.toLocaleString()}
                <span className="ml-2 text-xs font-normal text-slate-500">
                  (¥{Math.round(finalRow.mrrUsd * fxRate).toLocaleString()})
                </span>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <Coins className="h-4 w-4" />
                {isZh ? `${finalRow.month} 个月累计总营收` : `${finalRow.month}M Cumulative Revenue`}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900">
                ${finalRow.cumulativeRevenueUsd.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/85 p-4">
              <div className="text-xs font-medium text-slate-500">{isZh ? '期末在网活跃订户' : 'Active Subscribers'}</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900">{finalRow.activeCustomers.toLocaleString()}</div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white/85 p-4">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>{isZh ? '月度 MRR 复利增长曲线' : 'Monthly MRR Compounding Curve'}</span>
            <span className="font-normal text-slate-400">
              {isZh ? `净留存公式: Active(t) = Active(t-1)×(1-${churnPct}%) + ${newPerMonth}` : `Active(t) = Active(t-1)*(1-${churnPct}%) + ${newPerMonth}`}
            </span>
          </div>
          <div className="flex h-36 items-end gap-1.5 rounded-xl bg-slate-50/80 p-3">
            {compoundRows.map((row) => (
              <div key={row.month} className="group flex flex-1 flex-col items-center justify-end gap-1">
                <div
                  style={{ height: `${Math.max(8, Math.round((row.mrrUsd / maxMrr) * 100))}%` }}
                  className="w-full rounded-t-md bg-gradient-to-t from-blue-600 to-cyan-400 transition-all group-hover:from-blue-700"
                  title={`M${row.month}: $${row.mrrUsd} (${row.activeCustomers} users)`}
                />
                <span className="text-[10px] font-mono text-slate-400">M{row.month}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Default: ai-api-pricing-calculator
  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white/85 p-4 md:grid-cols-4">
        <div>
          <label className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>{isZh ? '日均 API 请求次数' : 'Daily Requests'}</span>
            <span className="font-mono text-blue-600">{dailyRequests.toLocaleString()}</span>
          </label>
          <input
            type="range"
            min={100}
            max={50000}
            step={100}
            value={dailyRequests}
            onChange={(e) => setDailyRequests(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <label className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>{isZh ? '单次输入 Tokens' : 'Avg Input Tokens'}</span>
            <span className="font-mono text-blue-600">{avgInputTokens}</span>
          </label>
          <input
            type="range"
            min={100}
            max={12000}
            step={100}
            value={avgInputTokens}
            onChange={(e) => setAvgInputTokens(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <label className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
            <span>{isZh ? '单次输出 Tokens' : 'Avg Output Tokens'}</span>
            <span className="font-mono text-blue-600">{avgOutputTokens}</span>
          </label>
          <input
            type="range"
            min={50}
            max={4000}
            step={50}
            value={avgOutputTokens}
            onChange={(e) => setAvgOutputTokens(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
          <div>
            <div className="text-[11px] text-slate-500">{isZh ? '货币显示' : 'Currency'}</div>
            <div className="text-xs font-bold text-slate-800">{showRmb ? 'CNY (¥) + USD' : 'USD ($)'}</div>
          </div>
          <button
            type="button"
            onClick={() => setShowRmb((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Calculator className="h-3.5 w-3.5" />
            {showRmb ? '¥ / $' : '$ USD'}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-blue-600" />
            {isZh
              ? `月消耗 ${( (dailyRequests * 30 * avgInputTokens) / 1e6 ).toFixed(1)}M 输入 / ${( (dailyRequests * 30 * avgOutputTokens) / 1e6 ).toFixed(1)}M 输出成本对比（由低到高）`
              : `30-Day Estimate (${((dailyRequests * 30 * avgInputTokens) / 1e6).toFixed(1)}M in / ${((dailyRequests * 30 * avgOutputTokens) / 1e6).toFixed(1)}M out)`}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-normal text-slate-400">
            <Sparkles className="h-3 w-3 text-cyan-500" />
            1 USD ≈ ¥{fxRate}
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {pricingRows.map(({ rate, monthlyCostUsd, pctOfMax }, idx) => (
            <div key={rate.id} className="grid items-center gap-3 px-4 py-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <div className="flex items-center gap-2">
                  {idx === 0 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {isZh ? '性价比首选' : 'Lowest Cost'}
                    </span>
                  )}
                  <span className="text-sm font-bold text-slate-900">{rate.model}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {rate.provider} · {isZh ? rate.noteZh : rate.noteEn}
                </div>
              </div>
              <div className="sm:col-span-3 font-mono text-[11px] text-slate-500">
                In ${rate.inputPer1MUsd}/M · Out ${rate.outputPer1MUsd}/M
              </div>
              <div className="sm:col-span-3">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${idx === 0 ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-600 to-cyan-400'}`}
                    style={{ width: `${Math.max(4, pctOfMax)}%` }}
                  />
                </div>
              </div>
              <div className="sm:col-span-2 text-right font-mono">
                <div className="text-sm font-bold text-slate-900">${monthlyCostUsd.toFixed(2)}</div>
                {showRmb && <div className="text-[11px] text-slate-500">¥{(monthlyCostUsd * fxRate).toFixed(1)}/月</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
