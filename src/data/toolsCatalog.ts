export type ToolCategory = 'image' | 'pdf' | 'ai' | 'dev';

export interface ToolCatalogEntry {
  slug: string;
  category: ToolCategory;
  nameEn: string;
  nameZh: string;
  shortEn: string;
  shortZh: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  faqEn: { q: string; a: string };
  faqZh: { q: string; a: string };
  hot?: boolean;
}

export const TOOLS_CATALOG: ToolCatalogEntry[] = [
  // ─── Image & Media ──────────────────────────────────────────────────────────
  {
    slug: 'image-compressor',
    category: 'image',
    nameEn: 'Smart Image Compressor',
    nameZh: '图片无损/高比压缩',
    shortEn: 'Shrink PNG, JPG & WebP locally with live size savings & ZIP download.',
    shortZh: '浏览器本地批量压缩 PNG/JPG/WebP，实时对比体积节省。',
    seoTitle: 'Free Browser Image Compressor (PNG, JPG, WebP, Zero Upload) | OmniKit',
    seoDescription:
      'Compress PNG, JPG, and WebP images right inside your browser with adjustable quality and zero server upload.',
    keywords: ['image compressor', 'compress png online', 'compress jpg browser'],
    faqEn: {
      q: 'Are my photos uploaded to compress them?',
      a: 'Never. All compression runs locally using browser HTML5 Canvas.',
    },
    faqZh: {
      q: '压缩图片会上传到服务器吗？',
      a: '不会。所有图片均在浏览器本地 Canvas 压缩处理，原图零上传。',
    },
    hot: true,
  },
  {
    slug: 'webp-png-converter',
    category: 'image',
    nameEn: 'WebP / PNG / JPG Converter',
    nameZh: 'WebP / PNG / JPG 互转',
    shortEn: 'Batch convert images between WebP, PNG, and JPEG instantly.',
    shortZh: '一键在 WebP、PNG、JPEG 之间批量转换格式，秒速下载。',
    seoTitle: 'Free WebP to PNG / JPG Batch Converter (Zero Upload) | OmniKit',
    seoDescription:
      'Convert WebP to PNG, PNG to WebP, or JPG in bulk inside your browser with no file limits.',
    keywords: ['webp to png', 'png to webp', 'image format converter'],
    faqEn: {
      q: 'Why convert PNGs to WebP?',
      a: 'WebP images are typically 25-35% smaller than PNG/JPG while keeping sharp edges.',
    },
    faqZh: {
      q: '为什么要把 PNG 转成 WebP？',
      a: 'WebP 在保持清晰画质的前提下通常可减小 25%–35% 体积，网页加载更快。',
    },
  },
  {
    slug: 'svg-to-png',
    category: 'image',
    nameEn: 'SVG to PNG & Favicon Pack',
    nameZh: 'SVG 转高清 PNG 与图标包',
    shortEn: 'Rasterize SVG logos into crisp 32px, 192px, 512px & 1024px PNG icons.',
    shortZh: '把 SVG 矢量图标一键导出为 32/192/512/1024px 高清 PNG 与 Favicon 包。',
    seoTitle: 'Free SVG to PNG & App Icon Pack Generator | OmniKit',
    seoDescription:
      'Convert any SVG logo into a multi-size PNG & Favicon ZIP bundle (16px to 1024px) locally.',
    keywords: ['svg to png', 'favicon generator', 'app icon pack'],
    faqEn: {
      q: 'Does this support transparent backgrounds?',
      a: 'Yes, exported PNGs preserve full alpha transparency cleanly.',
    },
    faqZh: {
      q: '导出后的图标支持透明底吗？',
      a: '支持，所有尺寸 PNG 均保留完整透明通道。',
    },
  },
  {
    slug: 'image-resizer-aspect-crop',
    category: 'image',
    nameEn: 'Social Aspect Ratio Cropper',
    nameZh: '多平台比例裁剪器',
    shortEn: 'Center-crop photos to 3:4 XHS, 16:9 YouTube, 1200x630 OG, or 1:1.',
    shortZh: '一键居中裁剪为 3:4 小红书、16:9 视频封面、OG 分享图或 1:1 头像。',
    seoTitle: 'Social Media Image Resizer (3:4, 16:9, OG 1200x630, 1:1) | OmniKit',
    seoDescription:
      'Crop and export images to exact social dimensions locally with zero watermarks.',
    keywords: ['image resizer', 'xiaohongshu 3:4 crop', 'og image size'],
    faqEn: {
      q: 'Which aspect ratios are preset?',
      a: '3:4 portrait, 4:5 Instagram/LinkedIn, 16:9 YouTube, 1200x630 OpenGraph, and 1:1 square.',
    },
    faqZh: {
      q: '内置了哪些常用社媒尺寸？',
      a: '包含 3:4 小红书、4:5 竖屏、16:9 横屏、1200×630 官网 OG 图与 1:1 正方形。',
    },
  },

  // ─── PDF Local Tools ────────────────────────────────────────────────────────
  {
    slug: 'pdf-merger',
    category: 'pdf',
    nameEn: 'Private PDF Merger',
    nameZh: 'PDF 本地合并',
    shortEn: 'Combine multiple PDF contracts or invoices in your browser—0 server upload.',
    shortZh: '浏览器本地直接合并多个合同、发票或资料 PDF，绝不上传云端。',
    seoTitle: 'Free Private PDF Merger (100% Browser Local, Zero Upload) | OmniKit',
    seoDescription:
      'Merge multiple PDF files securely inside your browser with zero file uploads or page limits.',
    keywords: ['merge pdf free', 'combine pdf locally', 'private pdf merger'],
    faqEn: {
      q: 'Is it safe for confidential contracts and invoices?',
      a: 'Yes. PDF assembly happens strictly in local browser memory via pdf-lib.',
    },
    faqZh: {
      q: '合并机密合同或账单安全吗？',
      a: '绝对安全，所有页面拼接均在浏览器本地内存完成，无任何网络传输。',
    },
    hot: true,
  },
  {
    slug: 'pdf-splitter',
    category: 'pdf',
    nameEn: 'PDF Page Extractor & Splitter',
    nameZh: 'PDF 按页拆分提取',
    shortEn: 'Extract exact pages (e.g. 1-3, 5) from any PDF into a clean download.',
    shortZh: '输入页码范围（如 1-3, 5）即可本地拆出指定页面生成新 PDF。',
    seoTitle: 'Free PDF Splitter & Page Extractor (Browser Local) | OmniKit',
    seoDescription:
      'Extract specific pages or ranges from a PDF locally in seconds without uploading.',
    keywords: ['split pdf online', 'extract pdf pages', 'pdf splitter free'],
    faqEn: {
      q: 'What page range formats work?',
      a: 'Comma-separated numbers and dashes like 1-3, 5, 8-10.',
    },
    faqZh: {
      q: '支持哪些页码提取语法？',
      a: '支持逗号与连字符组合，例如 1-3, 5, 8-10。',
    },
  },
  {
    slug: 'images-to-pdf',
    category: 'pdf',
    nameEn: 'Images to PDF Builder',
    nameZh: '多张图片合成 PDF',
    shortEn: 'Turn PNG/JPG receipts, scans, or slides into one crisp A4/fit PDF.',
    shortZh: '将多张票据、扫描件或长图合成为一个干净对齐的 PDF 文档。',
    seoTitle: 'Convert PNG & JPG Images to PDF Free (Local Browser) | OmniKit',
    seoDescription:
      'Combine PNG and JPG photos into a single PDF file inside your browser with zero watermarks.',
    keywords: ['images to pdf', 'jpg to pdf', 'png to pdf free'],
    faqEn: {
      q: 'Can I reorder images before exporting?',
      a: 'Yes, reorder or remove pages prior to generating the PDF.',
    },
    faqZh: {
      q: '合成前能调整图片顺序吗？',
      a: '可以，自由增删或上下调整顺序后再导出 PDF。',
    },
  },

  // ─── AI & SaaS Calculators (High Repeat & Intent) ──────────────────────────
  {
    slug: 'ai-api-pricing-calculator',
    category: 'ai',
    nameEn: '2026 LLM API Pricing Calculator',
    nameZh: '大模型 API 成本比价计算器',
    shortEn: 'Compare monthly token costs across DeepSeek, Gemini, GPT & Claude.',
    shortZh: '实时估算 DeepSeek / Gemini / GPT / Claude 每月调用花费并对比差价。',
    seoTitle: 'LLM API Pricing Calculator (DeepSeek vs Gemini vs GPT vs Claude) | OmniKit',
    seoDescription:
      'Calculate and compare monthly AI API token costs across DeepSeek, Gemini, OpenAI, and Anthropic models instantly.',
    keywords: ['llm api pricing calculator', 'deepseek vs gpt cost', 'ai token cost'],
    faqEn: {
      q: 'How are monthly LLM API costs calculated?',
      a: 'By multiplying daily requests x avg input/output tokens x 30 days against per-1M token model rates.',
    },
    faqZh: {
      q: '这个大模型费用是怎么算出来的？',
      a: '按日请求量 × 平均输入输出 Token 数 × 30 天，结合各模型每百万 Token 公开单价实时对比。',
    },
    hot: true,
  },
  {
    slug: 'ai-token-counter',
    category: 'ai',
    nameEn: 'Prompt Token & Context Estimator',
    nameZh: 'AI Prompt Token 实时计数器',
    shortEn: 'Estimate tokens, CJK/English ratio, and context window % before sending.',
    shortZh: '精确估算中英文混排 Prompt 消耗的 Token 数、字数与上下文占比。',
    seoTitle: 'Free AI Prompt Token Counter & Context Estimator | OmniKit',
    seoDescription:
      'Count words, CJK characters, and estimated LLM tokens locally before pasting prompts into API calls.',
    keywords: ['ai token counter', 'prompt token calculator', 'token估算'],
    faqEn: {
      q: 'Why count CJK and English separately?',
      a: 'English words average ~1.3 tokens while Chinese/Japanese characters typically take ~1.5-2 tokens depending on the tokenizer.',
    },
    faqZh: {
      q: '为什么要区分中英文计算 Token？',
      a: '英文单词约占 1.3 个 Token，而汉字通常占 1.5~2 个 Token，区分统计更贴近真实账单。',
    },
  },
  {
    slug: 'saas-compound-roi-calculator',
    category: 'ai',
    nameEn: 'SaaS Compounding & MRR Calculator',
    nameZh: 'SaaS 复利增长与 MRR 计算器',
    shortEn: 'Project 12-month compounding MRR from monthly signups, ARPU & churn.',
    shortZh: '输入客单价、月新增与流失率，推演 12 个月复利 MRR 与累计总收入曲线。',
    seoTitle: 'SaaS MRR Compounding & Churn Growth Calculator | OmniKit',
    seoDescription:
      'Model 12-month recurring SaaS revenue compounding with new customers, ARPU, and monthly churn.',
    keywords: ['saas mrr calculator', 'compound revenue calculator', 'churn calculator'],
    faqEn: {
      q: 'How does churn affect SaaS compounding?',
      a: 'Reducing monthly churn from 8% to 3% more than doubles 12-month steady-state ARR.',
    },
    faqZh: {
      q: '为什么降低流失率比单纯拉新更有复利？',
      a: '月流失率从 8% 降到 3%，一年后的稳定在网客户与月经常性收入（MRR）会拉开巨大差距。',
    },
  },

  // ─── Developer & Creator Daily Utilities ────────────────────────────────────
  {
    slug: 'json-formatter-validator',
    category: 'dev',
    nameEn: 'JSON Formatter & Validator',
    nameZh: 'JSON 格式化与校验',
    shortEn: 'Pretty-print, minify, validate syntax, and inspect JSON keys cleanly.',
    shortZh: '极速格式化、压缩与语法纠错 JSON 数据，支持一键复制。',
    seoTitle: 'Free JSON Formatter, Minifier & Syntax Validator | OmniKit',
    seoDescription:
      'Format, minify, and validate JSON payloads locally in your browser with clear error messages.',
    keywords: ['json formatter', 'json validator', 'json beautifier'],
    faqEn: {
      q: 'Can I minify formatted JSON back into one line?',
      a: 'Yes, click Minify for compact single-line API payloads.',
    },
    faqZh: {
      q: '支持把格式化后的 JSON 一键压缩成单行吗？',
      a: '支持，点击「压缩」即可生成紧凑单行文本。',
    },
    hot: true,
  },
  {
    slug: 'text-diff-checker',
    category: 'dev',
    nameEn: 'Side-by-Side Text Diff Checker',
    nameZh: '文本 / 代码行级对比',
    shortEn: 'Compare two prompts, configs, or copy drafts line-by-line.',
    shortZh: '逐行高亮对比两段文案、提示词或配置文件的新增与删改差异。',
    seoTitle: 'Free Online Text & Code Diff Checker | OmniKit',
    seoDescription:
      'Compare original vs modified text side by side locally with clear added and removed line highlights.',
    keywords: ['text diff checker', 'compare text online', '文本对比工具'],
    faqEn: {
      q: 'Is my pasted text stored anywhere?',
      a: 'No, comparison happens purely in browser memory.',
    },
    faqZh: {
      q: '粘贴的文本会被保存吗？',
      a: '不会，全流程在本地内存中对比完成。',
    },
  },
  {
    slug: 'regex-tester',
    category: 'dev',
    nameEn: 'Live Regex Tester & Presets',
    nameZh: '正则表达式实时测试',
    shortEn: 'Test JavaScript regex patterns with match highlights and ready presets.',
    shortZh: '实时高亮正则匹配结果与分组，内置邮箱/URL/手机号常用模板。',
    seoTitle: 'Free Online JavaScript Regex Tester & Cheat Sheet | OmniKit',
    seoDescription:
      'Test regular expressions live with flags, capture groups, and common validation presets.',
    keywords: ['regex tester', 'javascript regex online', '正则测试'],
    faqEn: {
      q: 'What regex flags are supported?',
      a: 'Standard JS flags including g (global), i (case-insensitive), and m (multiline).',
    },
    faqZh: {
      q: '支持哪些正则修饰符？',
      a: '支持 g（全局）、i（忽略大小写）、m（多行）等标准标志。',
    },
  },
  {
    slug: 'jwt-base64-decoder',
    category: 'dev',
    nameEn: 'JWT & Base64 Local Decoder',
    nameZh: 'JWT / Base64 本地解码器',
    shortEn: 'Inspect JWT headers/payloads or encode/decode UTF-8 Base64 securely.',
    shortZh: '本地安全解析 JWT Token 载荷或编解码中文 UTF-8 Base64。',
    seoTitle: 'Free Local JWT Decoder & UTF-8 Base64 Converter | OmniKit',
    seoDescription:
      'Decode JWT tokens and convert UTF-8 Base64 strings safely inside your browser without sending secrets over the network.',
    keywords: ['jwt decoder local', 'base64 encode decode', 'utf8 base64'],
    faqEn: {
      q: 'Why decode JWTs in a zero-upload tool?',
      a: 'Bearer tokens grant account access; decoding them in browser ensures tokens never touch third-party logs.',
    },
    faqZh: {
      q: '为什么要用本地工具解析 JWT？',
      a: 'JWT 往往自带用户鉴权身份，本地解码能确保令牌绝不经过第三方服务器日志。',
    },
  },
  {
    slug: 'password-uuid-generator',
    category: 'dev',
    nameEn: 'Crypto Password & UUID Generator',
    nameZh: '高强度密码与 UUID 批量生成',
    shortEn: 'Generate CSPRNG passwords & UUID v4 batches using Web Crypto API.',
    shortZh: '基于浏览器加密随机源批量生成强密码与 UUID v4。',
    seoTitle: 'Cryptographic Password & Bulk UUID v4 Generator | OmniKit',
    seoDescription:
      'Generate secure random passwords and bulk UUID v4 identifiers locally using window.crypto.',
    keywords: ['uuid v4 generator', 'strong password generator', '批量生成uuid'],
    faqEn: {
      q: 'How is randomness generated?',
      a: 'Strictly via browser window.crypto.getRandomValues and crypto.randomUUID.',
    },
    faqZh: {
      q: '随机性有保障吗？',
      a: '直接调用浏览器硬件级加密 API（crypto.getRandomValues / randomUUID）。',
    },
  },
  {
    slug: 'cron-expression-explainer',
    category: 'dev',
    nameEn: 'Cron Expression Builder & Explainer',
    nameZh: 'Cron 定时表达式翻译器',
    shortEn: 'Translate 5-field cron schedules into plain human descriptions & presets.',
    shortZh: '把 */30 * * * * 等 5 段式 Cron 翻译成直白中英文定时说明。',
    seoTitle: 'Free Cron Expression Generator & Explainer | OmniKit',
    seoDescription:
      'Build and decode 5-field cron schedules into clear human-readable run cadences.',
    keywords: ['cron expression explainer', 'cron generator', 'crontab在线生成'],
    faqEn: {
      q: 'Which cron format does this use?',
      a: 'Standard 5-field Unix/cloud cron (minute hour day-of-month month day-of-week).',
    },
    faqZh: {
      q: '采用哪种 Cron 标准？',
      a: '通用 5 段式标准（分 时 日 月 周），兼容 Linux、GitHub Actions 与云定时器。',
    },
  },
  {
    slug: 'markdown-table-word-counter',
    category: 'dev',
    nameEn: 'Social Word Counter & MD Cleaner',
    nameZh: '中英字数与平台字限检测',
    shortEn: 'Check X (280), Xiaohongshu (1000), & SEO title length limits live.',
    shortZh: '实时统计汉字/英文单词/行/段落及 X、小红书、SEO 标题字数上限。',
    seoTitle: 'Live Character, Word & Social Limit Counter (X, SEO, XHS) | OmniKit',
    seoDescription:
      'Count characters, words, lines, and reading time with live X, SEO title, and Xiaohongshu limit gauges.',
    keywords: ['word counter', 'character counter', 'seo title length checker'],
    faqEn: {
      q: 'What SEO limits should I watch?',
      a: 'Keep SEO titles around 50-60 characters and meta descriptions under 160 characters.',
    },
    faqZh: {
      q: '写 SEO 标题建议控制多少字？',
      a: '英文通常控制在 50–60 字符内，中文建议 25–30 汉字内避免搜索结果被截断。',
    },
  },
  {
    slug: 'utm-link-builder',
    category: 'dev',
    nameEn: 'Campaign UTM Link Builder',
    nameZh: 'UTM 推广追踪链接生成器',
    shortEn: 'Build clean utm_source, medium, and campaign tracking URLs accurately.',
    shortZh: '规范拼接 utm_source / medium / campaign 归因参数，告别链接出错。',
    seoTitle: 'Free Campaign UTM Link & Tracking URL Builder | OmniKit',
    seoDescription:
      'Construct clean UTM-tagged marketing URLs for newsletters, social posts, and ads in seconds.',
    keywords: ['utm builder', 'utm link generator', '推广链接生成'],
    faqEn: {
      q: 'Does it preserve existing query parameters?',
      a: 'Yes, it parses URLs with native URL() so existing parameters stay intact.',
    },
    faqZh: {
      q: '如果原链接已经带参数会弄乱吗？',
      a: '不会，基于标准 URL 解析器自动保留原有参数并追加规范 UTM 字段。',
    },
  },
];

export function getToolBySlug(slug: string): ToolCatalogEntry | undefined {
  return TOOLS_CATALOG.find((t) => t.slug === slug);
}
