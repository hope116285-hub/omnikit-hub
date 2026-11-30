export interface LlmModelRate {
  id: string;
  provider: string;
  model: string;
  inputPer1MUsd: number;
  outputPer1MUsd: number;
  cachedInputPer1MUsd?: number;
  noteEn: string;
  noteZh: string;
}

/**
 * Representative public API pricing tiers (USD per 1M tokens) for monthly cost simulation.
 */
export const LLM_MODEL_RATES: LlmModelRate[] = [
  {
    id: 'deepseek-v3',
    provider: 'DeepSeek',
    model: 'DeepSeek-V3 (Chat)',
    inputPer1MUsd: 0.27,
    outputPer1MUsd: 1.1,
    cachedInputPer1MUsd: 0.07,
    noteEn: 'Ultra-high value general reasoning & coding',
    noteZh: '极致性价比通用对话与代码主力',
  },
  {
    id: 'deepseek-r1',
    provider: 'DeepSeek',
    model: 'DeepSeek-R1 (Reasoner)',
    inputPer1MUsd: 0.55,
    outputPer1MUsd: 2.19,
    cachedInputPer1MUsd: 0.14,
    noteEn: 'Deep chain-of-thought reasoning',
    noteZh: '深度逻辑推理专精',
  },
  {
    id: 'gemini-2.5-flash',
    provider: 'Google',
    model: 'Gemini 2.5 Flash',
    inputPer1MUsd: 0.15,
    outputPer1MUsd: 0.6,
    noteEn: 'High-speed multimodal + free tier',
    noteZh: '高速多模态与免费开发额度友好',
  },
  {
    id: 'gemini-2.5-pro',
    provider: 'Google',
    model: 'Gemini 2.5 Pro',
    inputPer1MUsd: 1.25,
    outputPer1MUsd: 10.0,
    noteEn: 'Long-context coding & synthesis',
    noteZh: '超长上下文与复杂架构综合',
  },
  {
    id: 'gpt-4o-mini',
    provider: 'OpenAI',
    model: 'GPT-4o mini',
    inputPer1MUsd: 0.15,
    outputPer1MUsd: 0.6,
    noteEn: 'Fast lightweight structured outputs',
    noteZh: '轻量高速结构化提取',
  },
  {
    id: 'gpt-4o',
    provider: 'OpenAI',
    model: 'GPT-4o',
    inputPer1MUsd: 2.5,
    outputPer1MUsd: 10.0,
    noteEn: 'Flagship multimodal assistant',
    noteZh: '主流旗舰多模态',
  },
  {
    id: 'claude-sonnet',
    provider: 'Anthropic',
    model: 'Claude Sonnet',
    inputPer1MUsd: 3.0,
    outputPer1MUsd: 15.0,
    noteEn: 'Nuanced writing & agentic coding',
    noteZh: '细腻文案与工程代码首选',
  },
];

export function estimateMonthlyLlmCostUsd(input: {
  dailyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  rate: LlmModelRate;
}): { monthlyInputTokens: number; monthlyOutputTokens: number; monthlyCostUsd: number } {
  const reqs = Math.max(0, input.dailyRequests) * 30;
  const monthlyInputTokens = reqs * Math.max(0, input.avgInputTokens);
  const monthlyOutputTokens = reqs * Math.max(0, input.avgOutputTokens);
  const cost =
    (monthlyInputTokens / 1_000_000) * input.rate.inputPer1MUsd +
    (monthlyOutputTokens / 1_000_000) * input.rate.outputPer1MUsd;
  return {
    monthlyInputTokens,
    monthlyOutputTokens,
    monthlyCostUsd: Number(cost.toFixed(4)),
  };
}

export function estimateTokensFromText(text: string): {
  chars: number;
  cjkChars: number;
  englishWords: number;
  lines: number;
  estimatedTokens: number;
} {
  const chars = text.length;
  const cjkMatches = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkChars = cjkMatches ? cjkMatches.length : 0;
  const nonCjkText = text.replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ').trim();
  const englishWords = nonCjkText ? nonCjkText.split(/\s+/).filter(Boolean).length : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const estimatedTokens = Math.ceil(cjkChars * 1.6 + englishWords * 1.32);
  return { chars, cjkChars, englishWords, lines, estimatedTokens };
}

export interface CompoundMonthRow {
  month: number;
  activeCustomers: number;
  mrrUsd: number;
  cumulativeRevenueUsd: number;
}

export function projectSaasCompounding(input: {
  startingCustomers: number;
  newCustomersPerMonth: number;
  monthlyChurnPct: number;
  arpuUsd: number;
  months?: number;
}): CompoundMonthRow[] {
  const months = Math.min(36, Math.max(1, input.months ?? 12));
  const churnRate = Math.min(0.95, Math.max(0, input.monthlyChurnPct / 100));
  const rows: CompoundMonthRow[] = [];
  let active = Math.max(0, input.startingCustomers);
  let cumulative = 0;

  for (let m = 1; m <= months; m++) {
    active = active * (1 - churnRate) + Math.max(0, input.newCustomersPerMonth);
    const mrr = active * Math.max(0, input.arpuUsd);
    cumulative += mrr;
    rows.push({
      month: m,
      activeCustomers: Math.round(active * 10) / 10,
      mrrUsd: Math.round(mrr * 100) / 100,
      cumulativeRevenueUsd: Math.round(cumulative * 100) / 100,
    });
  }
  return rows;
}

export function parsePageSelection(spec: string, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const selected = new Set<number>();
  for (const part of spec.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [aRaw, bRaw] = trimmed.split('-');
      const a = Number(aRaw);
      const b = Number(bRaw);
      if (Number.isInteger(a) && Number.isInteger(b)) {
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(totalPages, Math.max(a, b));
        for (let p = start; p <= end; p++) selected.add(p - 1);
      }
    } else {
      const n = Number(trimmed);
      if (Number.isInteger(n) && n >= 1 && n <= totalPages) {
        selected.add(n - 1);
      }
    }
  }
  return Array.from(selected).sort((x, y) => x - y);
}

export function explainCronExpression(expr: string, lang: 'en' | 'zh'): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return lang === 'zh'
      ? '请输入标准 5 段式 Cron（分 时 日 月 周），例如：0 */2 * * *'
      : 'Enter a valid 5-field cron (min hour dom month dow), e.g. 0 */2 * * *';
  }
  const [min, hour, dom, mon, dow] = parts;
  if (expr.trim() === '* * * * *') {
    return lang === 'zh' ? '每分钟执行一次' : 'Runs every minute';
  }
  if (min.startsWith('*/') && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    const n = min.slice(2);
    return lang === 'zh' ? `每隔 ${n} 分钟执行一次` : `Runs every ${n} minutes`;
  }
  if (min === '0' && hour.startsWith('*/') && dom === '*' && mon === '*' && dow === '*') {
    const n = hour.slice(2);
    return lang === 'zh' ? `每隔 ${n} 小时的整点执行` : `Runs at minute 0 past every ${n} hours`;
  }
  if (lang === 'zh') {
    return `分钟 [${min}] · 小时 [${hour}] · 每月第 [${dom}] 日 · 月份 [${mon}] · 星期 [${dow}]`;
  }
  return `Minute [${min}] • Hour [${hour}] • Day [${dom}] • Month [${mon}] • Weekday [${dow}]`;
}
