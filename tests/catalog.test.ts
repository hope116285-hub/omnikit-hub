import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS_CATALOG, getToolBySlug } from '../src/data/toolsCatalog.ts';
import {
  LLM_MODEL_RATES,
  estimateMonthlyLlmCostUsd,
  estimateTokensFromText,
  projectSaasCompounding,
  parsePageSelection,
  explainCronExpression,
} from '../src/lib/calculators.ts';

test('TOOLS_CATALOG has 18 unique slugs with complete EN/ZH SEO metadata', () => {
  assert.equal(TOOLS_CATALOG.length, 18);
  const slugs = new Set(TOOLS_CATALOG.map((t) => t.slug));
  assert.equal(slugs.size, 18);

  for (const tool of TOOLS_CATALOG) {
    assert.ok(tool.slug.length > 3, `slug missing: ${tool.slug}`);
    assert.ok(tool.nameEn.length > 0 && tool.nameZh.length > 0, `names missing: ${tool.slug}`);
    assert.ok(tool.seoTitle.length >= 15, `seoTitle too short: ${tool.slug}`);
    assert.ok(tool.seoDescription.length >= 40, `seoDescription too short: ${tool.slug}`);
    assert.ok(tool.keywords.length >= 2, `keywords missing: ${tool.slug}`);
    assert.ok(tool.faqEn.q && tool.faqEn.a, `faqEn missing: ${tool.slug}`);
    assert.ok(tool.faqZh.q && tool.faqZh.a, `faqZh missing: ${tool.slug}`);
    assert.equal(getToolBySlug(tool.slug)?.slug, tool.slug);
  }
  assert.equal(getToolBySlug('non-existent-slug'), undefined);
});

test('estimateMonthlyLlmCostUsd computes monthly tokens and USD spend accurately', () => {
  assert.ok(LLM_MODEL_RATES.length >= 4);
  const rate = LLM_MODEL_RATES[0];
  const res = estimateMonthlyLlmCostUsd({
    dailyRequests: 1000,
    avgInputTokens: 1000,
    avgOutputTokens: 500,
    rate,
  });
  assert.equal(res.monthlyInputTokens, 30_000_000);
  assert.equal(res.monthlyOutputTokens, 15_000_000);
  const expected =
    (30_000_000 / 1_000_000) * rate.inputPer1MUsd +
    (15_000_000 / 1_000_000) * rate.outputPer1MUsd;
  assert.ok(Math.abs(res.monthlyCostUsd - expected) < 1e-6);
});

test('estimateTokensFromText counts chars, CJK, English words, lines, and tokens', () => {
  const empty = estimateTokensFromText('');
  assert.equal(empty.chars, 0);
  assert.equal(empty.estimatedTokens, 0);

  const mixed = estimateTokensFromText('Hello world\n你好世界');
  assert.equal(mixed.lines, 2);
  assert.equal(mixed.cjkChars, 4);
  assert.equal(mixed.englishWords, 2);
  assert.ok(mixed.estimatedTokens >= 6);
});

test('projectSaasCompounding projects 12 months by default with positive compounding', () => {
  const rows = projectSaasCompounding({
    startingCustomers: 10,
    newCustomersPerMonth: 15,
    monthlyChurnPct: 5,
    arpuUsd: 20,
  });
  assert.equal(rows.length, 12);
  assert.equal(rows[0].month, 1);
  assert.ok(rows[11].activeCustomers > rows[0].activeCustomers);
  assert.ok(rows[11].cumulativeRevenueUsd > rows[11].mrrUsd);
});

test('parsePageSelection parses ranges, single pages, deduplicates and bounds-checks', () => {
  assert.deepEqual(parsePageSelection('1, 3-5, 2, 5, 99', 6), [0, 1, 2, 3, 4]);
  assert.deepEqual(parsePageSelection('', 4), []);
  assert.deepEqual(parsePageSelection('2-4', 5), [1, 2, 3]);
});

test('explainCronExpression returns non-empty explanations in EN and ZH', () => {
  const en = explainCronExpression('0 */2 * * *', 'en');
  const zh = explainCronExpression('0 */2 * * *', 'zh');
  assert.ok(en.length > 5);
  assert.ok(zh.length > 3);
});
