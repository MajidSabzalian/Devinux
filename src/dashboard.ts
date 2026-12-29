// Devinux UI Toolkit - CRM dashboard demo
// ----------------------------------------------------------------------------
// A standalone, RTL CRM dashboard that is assembled only from Devinux
// components (Button, TextBox, ComboBox, CheckBox, CheckBoxList, RadioBoxList,
// ListBox, Slider, MenuBar, TabControl, Page + GridView).
// The KPI sparklines, the sales line chart, the funnel and the source donut are
// light page-level SVG helpers, not toolkit controls.
// ----------------------------------------------------------------------------

import { devinuxButton } from './controls/devinuxButton.js';
import { devinuxTextBox } from './controls/devinuxTextBox.js';
import { devinuxCheckBox } from './controls/devinuxCheckBox.js';
import { devinuxCheckBoxList } from './controls/devinuxCheckBoxList.js';
import { devinuxRadioBoxList } from './controls/devinuxRadioBoxList.js';
import { devinuxListBox, type ListBoxItem } from './controls/devinuxListBox.js';
import { devinuxComboBox, type ComboBoxItem } from './controls/devinuxComboBox.js';
import { devinuxPage } from './controls/devinuxPage.js';
import { devinuxTabControl } from './controls/devinuxTabControl.js';
import { devinuxSlider, type SliderItem } from './controls/devinuxSlider.js';
import { devinuxGridView, type GridViewColumnDef } from './controls/devinuxGridView.js';
import { devinuxMenuBar, type MenuBarItem } from './controls/devinuxMenuBar.js';
import { devinuxNotifyCenter } from './controls/devinuxNotifyCenter.js';

// ============================================================================
// Helpers
// ============================================================================

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  html?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const IR = (n: number): string => new Intl.NumberFormat('fa-IR').format(n);
const IR1 = (n: number): string =>
  new Intl.NumberFormat('fa-IR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);

// ============================================================================
// Types
// ============================================================================

interface OwnerBadge {
  ab: string;
  color: string;
}

interface Kpi {
  label: string;
  value: string;
  suffix?: string;
  delta: string;
  dir: 'up' | 'down' | 'flat';
  icon: string;
  color: string;
  spark: number[];
}

interface NamedSeries {
  key: string;
  name: string;
  color: string;
  values: number[];
}

interface RangeData {
  labels: string[];
  series: NamedSeries[];
}

type RangeKey = 'week' | 'month' | 'quarter';

// ============================================================================
// Shared UI state
// ============================================================================

let chartHost: HTMLElement | null = null;
let legendHost: HTMLElement | null = null;
let taskList: devinuxListBox | null = null;
let newLeadModal: devinuxPage | null = null;

const chartState: { range: RangeKey; series: string[] } = { range: 'month', series: ['sales', 'target'] };

// ============================================================================
// Palette + badges
// ============================================================================

const C = {
  primary: '#0d6efd',
  violet: '#6f5cff',
  teal: '#12b886',
  sky: '#0ea5e9',
  amber: '#f59f00',
  rose: '#f43f5e'
};

// Persian UI strings for the data widgets (their defaults are English).
const GRID_TEXTS = {
  firstText: 'اول',
  prevText: 'قبلی',
  nextText: 'بعدی',
  lastText: 'آخر',
  pageLabel: 'صفحه',
  ofLabel: 'از',
  itemsLabel: 'ردیف',
  filterPlaceholder: 'جست‌وجو…',
  noMatchText: 'نتیجه‌ای یافت نشد',
  loadingText: 'در حال بارگذاری…',
  errorText: 'خطا در بارگذاری داده',
  sortAscLabel: 'مرتب‌سازی صعودی',
  sortDescLabel: 'مرتب‌سازی نزولی',
  expandText: 'باز کردن',
  collapseText: 'بستن'
};

const LIST_TEXTS = {
  firstText: 'اول',
  prevText: 'قبلی',
  nextText: 'بعدی',
  lastText: 'آخر',
  pageLabel: 'صفحه',
  ofLabel: 'از',
  itemsLabel: 'مورد',
  emptyText: 'موردی نیست',
  noMatchText: 'نتیجه‌ای نیست',
  loadingText: 'در حال بارگذاری…',
  errorText: 'خطا در بارگذاری'
};

const SOURCE_BADGES: Record<string, string> = {
  'وبسایت': 'info',
  'کمپین تبلیغاتی': 'warning',
  'نمایشگاه': 'success',
  'معرفی مشتری': 'muted',
  'تماس مستقیم': 'danger'
};

const LEAD_STAGE_BADGES: Record<string, string> = {
  'جدید': 'muted',
  'در حال پیگیری': 'info',
  'واجد شرایط': 'warning',
  'تبدیل‌شده': 'success',
  'منصرف': 'danger'
};

const DEAL_STAGE_BADGES: Record<string, string> = {
  'ایجاد': 'muted',
  'پیشنهاد': 'info',
  'مذاکره': 'warning',
  'بسته‌شده': 'success',
  'از دست رفته': 'danger'
};

const TIER_BADGES: Record<string, string> = { 'طلایی': 'warning', 'نقره‌ای': 'info', 'برنزی': 'muted' };
const CUSTOMER_STATUS_BADGES: Record<string, string> = { 'فعال': 'success', 'معلق': 'warning', 'غیرفعال': 'muted' };
const INVOICE_STATUS_BADGES: Record<string, string> = {
  'پرداخت‌شده': 'success',
  'در انتظار': 'warning',
  'معوق': 'danger',
  'پیش‌نویس': 'muted'
};

const OWNER_INFO: Record<string, OwnerBadge> = {
  'سارا محمدی': { ab: 'سم', color: C.violet },
  'امیر کریمی': { ab: 'اک', color: C.sky },
  'نگار رستمی': { ab: 'نر', color: C.teal },
  'رضا احمدی': { ab: 'را', color: C.amber },
  'لیلا نوری': { ab: 'لن', color: C.rose },
  'کاوه صادقی': { ab: 'کس', color: C.primary }
};

// ============================================================================
// Data
// ============================================================================

const KPIS: Kpi[] = [
  { label: 'درآمد ماه جاری', value: '۴٫۸', suffix: 'میلیارد تومان', delta: '+۱۸٪', dir: 'up', icon: 'fa-chart-line', color: C.primary, spark: [22, 26, 24, 30, 28, 34, 33, 40, 38, 45, 43, 52] },
  { label: 'معاملات باز', value: '۱۲۴', suffix: 'پرونده', delta: '+۹٪', dir: 'up', icon: 'fa-handshake', color: C.violet, spark: [40, 42, 39, 44, 46, 45, 49, 51, 50, 54, 58, 61] },
  { label: 'سرنخ‌های جدید', value: '۳۸۶', suffix: 'این ماه', delta: '+۲۲٪', dir: 'up', icon: 'fa-user-plus', color: C.teal, spark: [12, 18, 15, 22, 26, 24, 31, 29, 35, 38, 41, 46] },
  { label: 'نرخ تبدیل', value: '۳۲٪', suffix: 'سرنخ به معامله', delta: '+۳٪', dir: 'up', icon: 'fa-bullseye', color: C.sky, spark: [24, 25, 27, 26, 28, 29, 28, 30, 31, 30, 32, 32] },
  { label: 'مشتریان فعال', value: '۱٫۲۴۸', suffix: 'حساب', delta: '+۵٪', dir: 'up', icon: 'fa-users', color: C.amber, spark: [1100, 1120, 1140, 1155, 1170, 1180, 1195, 1205, 1215, 1230, 1240, 1248] },
  { label: 'میانگین زمان فروش', value: '۲۱', suffix: 'روز', delta: '−۴ روز', dir: 'down', icon: 'fa-clock', color: C.rose, spark: [29, 28, 28, 27, 26, 26, 25, 24, 23, 23, 22, 21] }
];

const RANGES: Record<RangeKey, RangeData> = {
  week: {
    labels: ['شنبه', 'یک‌شنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'],
    series: [
      { key: 'sales', name: 'فروش', color: C.primary, values: [42, 58, 51, 63, 72, 68, 84] },
      { key: 'target', name: 'هدف', color: C.teal, values: [50, 55, 58, 60, 66, 70, 78] }
    ]
  },
  month: {
    labels: ['فرو', 'ارد', 'خرد', 'تیر', 'مرد', 'شهر', 'مهر', 'آبا', 'آذر', 'دی', 'بهم', 'اسف'],
    series: [
      { key: 'sales', name: 'فروش', color: C.primary, values: [820, 910, 860, 1020, 1180, 1120, 1260, 1340, 1210, 1420, 1380, 1560] },
      { key: 'target', name: 'هدف', color: C.teal, values: [900, 900, 950, 1000, 1050, 1100, 1150, 1200, 1250, 1300, 1350, 1400] }
    ]
  },
  quarter: {
    labels: ['بهار ۰۲', 'تابـ ۰۲', 'پایـ ۰۲', 'زمـ ۰۲', 'بهار ۰۳', 'تابـ ۰۳', 'پایـ ۰۳', 'زمـ ۰۳'],
    series: [
      { key: 'sales', name: 'فروش', color: C.primary, values: [2600, 3180, 3520, 3980, 4210, 4620, 4980, 5340] },
      { key: 'target', name: 'هدف', color: C.teal, values: [2800, 3000, 3300, 3600, 3900, 4200, 4500, 4800] }
    ]
  }
};

const FUNNEL: Array<{ label: string; count: number; color: string }> = [
  { label: 'سرنخ‌های جذب‌شده', count: 386, color: C.primary },
  { label: 'واجد شرایط', count: 214, color: C.sky },
  { label: 'پیشنهاد ارسال‌شده', count: 144, color: C.violet },
  { label: 'در مذاکره', count: 78, color: C.amber },
  { label: 'بسته‌شده (موفق)', count: 42, color: C.teal }
];

const SOURCES: Array<{ label: string; value: number; color: string }> = [
  { label: 'وبسایت', value: 148, color: C.primary },
  { label: 'کمپین تبلیغاتی', value: 96, color: C.violet },
  { label: 'نمایشگاه', value: 62, color: C.teal },
  { label: 'معرفی مشتری', value: 44, color: C.amber },
  { label: 'تماس مستقیم', value: 26, color: C.rose }
];

const PRODUCTS: Array<{ name: string; sales: number; color: string }> = [
  { name: 'اشتراک سازمانی (Enterprise)', sales: 1240, color: C.primary },
  { name: 'پکیج تیمی (Team)', sales: 860, color: C.violet },
  { name: 'حرفه‌ای (Professional)', sales: 640, color: C.sky },
  { name: 'خدمات پشتیبانی سالانه', sales: 420, color: C.teal },
  { name: 'آموزش و استقرار', sales: 260, color: C.amber },
  { name: 'افزونهٔ تحلیل داده', sales: 180, color: C.rose }
];

const REPS: Array<{ name: string; ab: string; color: string; deals: number; revenue: number; quota: number }> = [
  { name: 'سارا محمدی', ab: 'سم', color: C.violet, deals: 38, revenue: 980, quota: 1200 },
  { name: 'امیر کریمی', ab: 'اک', color: C.sky, deals: 31, revenue: 840, quota: 950 },
  { name: 'نگار رستمی', ab: 'نر', color: C.teal, deals: 27, revenue: 760, quota: 900 },
  { name: 'رضا احمدی', ab: 'را', color: C.amber, deals: 22, revenue: 610, quota: 800 },
  { name: 'لیلا نوری', ab: 'لن', color: C.rose, deals: 18, revenue: 480, quota: 700 }
];

const TASKS: ListBoxItem[] = [
  { label: 'تماس با شرکت پارس‌صنعت', value: 't1', icon: 'fa-phone', description: 'پیگیری پیشنهاد قیمت · سررسید امروز ۱۰:۳۰' },
  { label: 'ارسال قرارداد به داده‌گستر', value: 't2', icon: 'fa-file-signature', description: 'بازبینی حقوقی انجام شد · امروز ۱۲:۰۰' },
  { label: 'جلسهٔ نمایش محصول', value: 't3', icon: 'fa-chalkboard-user', description: 'تیم رایان‌سیستم · امروز ۱۴:۰۰' },
  { label: 'پیگیری فاکتور معوق', value: 't4', icon: 'fa-file-invoice', description: 'شرکت آریا تجارت · ۸ روز تأخیر' },
  { label: 'بروزرسانی اطلاعات مشتری', value: 't5', icon: 'fa-building', description: 'گستر پردازش · ۱۶:۳۰' },
  { label: 'ثبت گزارش هفتگی تیم', value: 't6', icon: 'fa-clipboard-list', description: 'سالن فروش · پایان امروز' },
  { label: 'تهیهٔ پیشنهاد قیمت جدید', value: 't7', icon: 'fa-calculator', description: 'نوآوران هوشمند · فردا' },
  { label: 'بررسی رضایت مشتری', value: 't8', icon: 'fa-face-smile', description: 'نظرسنجی پس از تحویل · این هفته' },
  { label: 'آماده‌سازی گزارش مدیریتی', value: 't9', icon: 'fa-chart-pie', description: 'خلاصهٔ فروش مهر · این هفته' }
];

const URGENT_TASKS: ListBoxItem[] = [
  TASKS[0],
  TASKS[2],
  TASKS[3],
  TASKS[5]
];

const FEED: Array<{ icon: string; color: string; text: string; time: string }> = [
  { icon: 'fa-handshake', color: C.teal, text: '<b>سارا محمدی</b> یک معاملهٔ جدید به ارزش ۳۲۰ میلیون ثبت کرد', time: '۱۲ دقیقه پیش' },
  { icon: 'fa-user-plus', color: C.primary, text: '<b>امیر کریمی</b> سرنخ «شرکت نوآوران هوشمند» را واجد شرایط کرد', time: '۳۵ دقیقه پیش' },
  { icon: 'fa-file-invoice', color: C.amber, text: 'فاکتور <b>#۱۴۰۳-۲۲۱</b> پرداخت شد', time: '۲ ساعت پیش' },
  { icon: 'fa-phone', color: C.sky, text: '<b>نگار رستمی</b> با مشتری گستر پردازش تماس گرفت', time: '۳ ساعت پیش' },
  { icon: 'fa-calendar-check', color: C.violet, text: 'جلسهٔ تیمی فروش برای فردا ساعت ۹:۰۰ برنامه‌ریزی شد', time: 'دیروز' },
  { icon: 'fa-arrow-trend-up', color: C.teal, text: 'نرخ تبدیل هفتهٔ گذشته به <b>۳۲٪</b> رسید', time: 'دیروز' }
];

interface LeadRow { id: string; lead: string; company: string; companyColor: string; source: string; score: number; stage: string; value: number; owner: string; created: string; }

const LEADS: LeadRow[] = [
  { id: 'L-1', lead: 'شرکت پارس‌صنعت', company: 'پارس‌صنعت', companyColor: C.primary, source: 'وبسایت', score: 88, stage: 'در حال پیگیری', value: 420, owner: 'سارا محمدی', created: '۱۴۰۳/۰۹/۰۵' },
  { id: 'L-2', lead: 'نوآوران هوشمند', company: 'نوآوران', companyColor: C.violet, source: 'کمپین تبلیغاتی', score: 74, stage: 'واجد شرایط', value: 310, owner: 'امیر کریمی', created: '۱۴۰۳/۰۹/۰۶' },
  { id: 'L-3', lead: 'داده‌گستر آسیا', company: 'داده‌گستر', companyColor: C.teal, source: 'معرفی مشتری', score: 91, stage: 'تبدیل‌شده', value: 680, owner: 'نگار رستمی', created: '۱۴۰۳/۰۹/۰۷' },
  { id: 'L-4', lead: 'آریا تجارت', company: 'آریا', companyColor: C.amber, source: 'نمایشگاه', score: 62, stage: 'جدید', value: 180, owner: 'رضا احمدی', created: '۱۴۰۳/۰۹/۰۸' },
  { id: 'L-5', lead: 'گستر پردازش', company: 'گستر', companyColor: C.rose, source: 'تماس مستقیم', score: 55, stage: 'در حال پیگیری', value: 240, owner: 'لیلا نوری', created: '۱۴۰۳/۰۹/۰۹' },
  { id: 'L-6', lead: 'رایان‌سیستم', company: 'رایان‌سیستم', companyColor: C.sky, source: 'وبسایت', score: 79, stage: 'واجد شرایط', value: 520, owner: 'کاوه صادقی', created: '۱۴۰۳/۰۹/۱۰' },
  { id: 'L-7', lead: 'فناوران شرق', company: 'فناوران', companyColor: C.primary, source: 'کمپین تبلیغاتی', score: 41, stage: 'منصرف', value: 0, owner: 'سارا محمدی', created: '۱۴۰۳/۰۹/۱۱' },
  { id: 'L-8', lead: 'هوش‌افزار کویر', company: 'هوش‌افزار', companyColor: C.violet, source: 'نمایشگاه', score: 83, stage: 'تبدیل‌شده', value: 610, owner: 'امیر کریمی', created: '۱۴۰۳/۰۹/۱۲' },
  { id: 'L-9', lead: 'سیستم‌سازان البرز', company: 'البرز', companyColor: C.teal, source: 'معرفی مشتری', score: 68, stage: 'در حال پیگیری', value: 330, owner: 'نگار رستمی', created: '۱۴۰۳/۰۹/۱۳' },
  { id: 'L-10', lead: 'پیشگام داده', company: 'پیشگام', companyColor: C.amber, source: 'وبسایت', score: 72, stage: 'واجد شرایط', value: 290, owner: 'رضا احمدی', created: '۱۴۰۳/۰۹/۱۴' },
  { id: 'L-11', lead: 'تجارت الکترونیک زاگرس', company: 'زاگرس', companyColor: C.rose, source: 'تماس مستقیم', score: 57, stage: 'جدید', value: 200, owner: 'لیلا نوری', created: '۱۴۰۳/۰۹/۱۵' },
  { id: 'L-12', lead: 'مرکز دادهٔ ایرانیان', company: 'دادهٔ ایرانیان', companyColor: C.sky, source: 'کمپین تبلیغاتی', score: 85, stage: 'در حال پیگیری', value: 470, owner: 'کاوه صادقی', created: '۱۴۰۳/۰۹/۱۶' }
];

interface DealRow { id: string; title: string; customer: string; amount: number; stage: string; probability: number; owner: string; closeDate: string; }

const DEALS: DealRow[] = [
  { id: 'D-1', title: 'قرارداد سالانهٔ پارس‌صنعت', customer: 'پارس‌صنعت', amount: 960, stage: 'بسته‌شده', probability: 100, owner: 'سارا محمدی', closeDate: '۱۴۰۳/۰۹/۰۲' },
  { id: 'D-2', title: 'اشتراک سازمانی داده‌گستر', customer: 'داده‌گستر', amount: 720, stage: 'بسته‌شده', probability: 100, owner: 'نگار رستمی', closeDate: '۱۴۰۳/۰۹/۰۵' },
  { id: 'D-3', title: 'پکیج تیمی نوآوران', customer: 'نوآوران', amount: 480, stage: 'مذاکره', probability: 70, owner: 'امیر کریمی', closeDate: '۱۴۰۳/۰۹/۲۸' },
  { id: 'D-4', title: 'استقرار رایان‌سیستم', customer: 'رایان‌سیستم', amount: 640, stage: 'پیشنهاد', probability: 55, owner: 'کاوه صادقی', closeDate: '۱۴۰۳/۱۰/۰۳' },
  { id: 'D-5', title: 'بروزرسانی هوش‌افزار کویر', customer: 'هوش‌افزار', amount: 350, stage: 'مذاکره', probability: 65, owner: 'امیر کریمی', closeDate: '۱۴۰۳/۱۰/۰۷' },
  { id: 'D-6', title: 'اشتراک پرمیوم آریا تجارت', customer: 'آریا', amount: 280, stage: 'پیشنهاد', probability: 40, owner: 'رضا احمدی', closeDate: '۱۴۰۳/۱۰/۱۰' },
  { id: 'D-7', title: 'خدمات پشتیبانی گستر پردازش', customer: 'گستر', amount: 190, stage: 'ایجاد', probability: 25, owner: 'لیلا نوری', closeDate: '۱۴۰۳/۱۰/۱۴' },
  { id: 'D-8', title: 'افزونهٔ تحلیل مرکز داده', customer: 'دادهٔ ایرانیان', amount: 410, stage: 'مذاکره', probability: 60, owner: 'کاوه صادقی', closeDate: '۱۴۰۳/۱۰/۱۸' },
  { id: 'D-9', title: 'قرارداد سازمانی البرز', customer: 'البرز', amount: 530, stage: 'پیشنهاد', probability: 50, owner: 'نگار رستمی', closeDate: '۱۴۰۳/۱۰/۲۲' },
  { id: 'D-10', title: 'پکیج آموزشی پیشگام داده', customer: 'پیشگام', amount: 140, stage: 'از دست رفته', probability: 0, owner: 'رضا احمدی', closeDate: '۱۴۰۳/۰۹/۲۰' }
];

interface CustomerRow { id: string; company: string; companyColor: string; industry: string; city: string; tier: string; revenue: number; status: string; score: number; }

const CUSTOMERS: CustomerRow[] = [
  { id: 'C-1', company: 'پارس‌صنعت', companyColor: C.primary, industry: 'صنعتی', city: 'تهران', tier: 'طلایی', revenue: 4820, status: 'فعال', score: 4.6 },
  { id: 'C-2', company: 'داده‌گستر آسیا', companyColor: C.teal, industry: 'فناوری اطلاعات', city: 'تهران', tier: 'طلایی', revenue: 3960, status: 'فعال', score: 4.8 },
  { id: 'C-3', company: 'رایان‌سیستم', companyColor: C.sky, industry: 'نرم‌افزار', city: 'اصفهان', tier: 'نقره‌ای', revenue: 2480, status: 'فعال', score: 4.2 },
  { id: 'C-4', company: 'هوش‌افزار کویر', companyColor: C.violet, industry: 'فناوری اطلاعات', city: 'یزد', tier: 'نقره‌ای', revenue: 2140, status: 'فعال', score: 4.1 },
  { id: 'C-5', company: 'آریا تجارت', companyColor: C.amber, industry: 'بازرگانی', city: 'شیراز', tier: 'برنزی', revenue: 1280, status: 'معلق', score: 3.5 },
  { id: 'C-6', company: 'گستر پردازش', companyColor: C.rose, industry: 'خدمات', city: 'تهران', tier: 'نقره‌ای', revenue: 1860, status: 'فعال', score: 3.9 },
  { id: 'C-7', company: 'نوآوران هوشمند', companyColor: C.violet, industry: 'استارتاپ', city: 'تهران', tier: 'برنزی', revenue: 940, status: 'فعال', score: 3.7 },
  { id: 'C-8', company: 'سیستم‌سازان البرز', companyColor: C.teal, industry: 'صنعتی', city: 'کرج', tier: 'برنزی', revenue: 820, status: 'غیرفعال', score: 3.1 },
  { id: 'C-9', company: 'پیشگام داده', companyColor: C.amber, industry: 'داده و تحلیل', city: 'مشهد', tier: 'نقره‌ای', revenue: 1620, status: 'فعال', score: 4.0 },
  { id: 'C-10', company: 'مرکز دادهٔ ایرانیان', companyColor: C.sky, industry: 'زیرساخت', city: 'تهران', tier: 'طلایی', revenue: 3280, status: 'فعال', score: 4.5 }
];

interface ActivityRow { id: string; type: string; icon: string; subject: string; related: string; due: string; owner: string; status: string; }

const ACTIVITIES: ActivityRow[] = [
  { id: 'A-1', type: 'تماس', icon: 'fa-phone', subject: 'پیگیری پیشنهاد قیمت', related: 'پارس‌صنعت', due: 'امروز ۱۰:۳۰', owner: 'سارا محمدی', status: 'در انتظار' },
  { id: 'A-2', type: 'جلسه', icon: 'fa-chalkboard-user', subject: 'نمایش محصول سازمانی', related: 'رایان‌سیستم', due: 'امروز ۱۴:۰۰', owner: 'کاوه صادقی', status: 'برنامه‌ریزی‌شده' },
  { id: 'A-3', type: 'ایمیل', icon: 'fa-envelope', subject: 'ارسال قرارداد و پیوست', related: 'داده‌گستر', due: 'امروز ۱۲:۰۰', owner: 'نگار رستمی', status: 'انجام‌شده' },
  { id: 'A-4', type: 'وظیفه', icon: 'fa-list-check', subject: 'بازبینی فاکتور معوق', related: 'آریا تجارت', due: 'فردا ۰۹:۰۰', owner: 'رضا احمدی', status: 'عقب‌افتاده' },
  { id: 'A-5', type: 'یادداشت', icon: 'fa-note-sticky', subject: 'ثبت بازخورد مشتری', related: 'هوش‌افزار', due: 'فردا ۱۶:۳۰', owner: 'امیر کریمی', status: 'در انتظار' },
  { id: 'A-6', type: 'جلسه', icon: 'fa-users', subject: 'جلسهٔ هفتگی تیم فروش', related: 'تیم فروش', due: 'شنبه ۰۹:۰۰', owner: 'سارا محمدی', status: 'برنامه‌ریزی‌شده' },
  { id: 'A-7', type: 'تماس', icon: 'fa-phone', subject: 'پیگیری رضایت پس از تحویل', related: 'گستر پردازش', due: 'دیروز', owner: 'لیلا نوری', status: 'انجام‌شده' },
  { id: 'A-8', type: 'وظیفه', icon: 'fa-clipboard-list', subject: 'تهیهٔ گزارش مدیریتی', related: 'داشبورد', due: 'پایان هفته', owner: 'سارا محمدی', status: 'در انتظار' }
];

const ACTIVITY_STATUS_BADGES: Record<string, string> = {
  'در انتظار': 'info',
  'برنامه‌ریزی‌شده': 'muted',
  'انجام‌شده': 'success',
  'عقب‌افتاده': 'warning'
};

interface InvoiceRow { id: string; number: string; customer: string; amount: number; issued: string; due: string; status: string; }

const INVOICES: InvoiceRow[] = [
  { id: 'I-1', number: '۱۴۰۳-۲۰۵', customer: 'پارس‌صنعت', amount: 480, issued: '۱۴۰۳/۰۸/۲۸', due: '۱۴۰۳/۰۹/۱۰', status: 'پرداخت‌شده' },
  { id: 'I-2', number: '۱۴۰۳-۲۱۰', customer: 'داده‌گستر', amount: 360, issued: '۱۴۰۳/۰۹/۰۱', due: '۱۴۰۳/۰۹/۱۵', status: 'پرداخت‌شده' },
  { id: 'I-3', number: '۱۴۰۳-۲۱۸', customer: 'رایان‌سیستم', amount: 240, issued: '۱۴۰۳/۰۹/۰۵', due: '۱۴۰۳/۰۹/۲۰', status: 'در انتظار' },
  { id: 'I-4', number: '۱۴۰۳-۲۲۱', customer: 'هوش‌افزار', amount: 180, issued: '۱۴۰۳/۰۹/۰۶', due: '۱۴۰۳/۰۹/۲۱', status: 'پرداخت‌شده' },
  { id: 'I-5', number: '۱۴۰۳-۲۲۵', customer: 'آریا تجارت', amount: 120, issued: '۱۴۰۳/۰۹/۰۸', due: '۱۴۰۳/۰۹/۱۸', status: 'معوق' },
  { id: 'I-6', number: '۱۴۰۳-۲۳۰', customer: 'گستر پردازش', amount: 160, issued: '۱۴۰۳/۰۹/۱۱', due: '۱۴۰۳/۰۹/۲۵', status: 'معوق' },
  { id: 'I-7', number: '۱۴۰۳-۲۳۴', customer: 'نوآوران', amount: 90, issued: '۱۴۰۳/۰۹/۱۴', due: '۱۴۰۳/۰۹/۲۸', status: 'در انتظار' },
  { id: 'I-8', number: '۱۴۰۳-۲۴۰', customer: 'مرکز داده', amount: 410, issued: '۱۴۰۳/۰۹/۱۵', due: '۱۴۰۳/۱۰/۰۱', status: 'پیش‌نویس' }
];

// ============================================================================
// SVG chart helpers
// ============================================================================

function sparkline(values: number[], color: string): string {
  const w = 78;
  const h = 30;
  const pad = 3;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  const points = values.map((v, i) => {
    const x = pad + i * step;
    const y = h - pad - ((v - min) / range) * (h - pad * 2);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const d = points.map((p, i) => `${i ? 'L' : 'M'} ${p}`).join(' ');
  return `<svg class="crm-kpi__spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function lineChart(labels: string[], series: NamedSeries[]): string {
  const w = 720;
  const h = 250;
  const left = 20;
  const right = 20;
  const top = 24;
  const bottom = 36;
  const plotW = w - left - right;
  const plotH = h - top - bottom;
  const max = Math.max(...series.flatMap(s => s.values)) * 1.05;
  const min = 0;
  const range = max - min || 1;
  const count = labels.length;
  const stepX = count > 1 ? plotW / (count - 1) : plotW;
  const x = (i: number): number => left + i * stepX;
  const y = (v: number): number => top + plotH - ((v - min) / range) * plotH;

  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const gy = (top + plotH * (g / 4)).toFixed(1);
    grid += `<line x1="${left}" y1="${gy}" x2="${w - right}" y2="${gy}" stroke="currentColor" stroke-opacity="0.12"/>`;
  }

  const first = series[0];
  const areaPts = first.values.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' L ');
  const baseline = (top + plotH).toFixed(1);
  const area = `<path d="M ${left} ${baseline} L ${areaPts} L ${x(count - 1).toFixed(1)} ${baseline} Z" fill="url(#crmArea)"/>`;

  const lines = series
    .map(
      s =>
        `<path d="${s.values.map((v, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');

  const dots = series
    .map(
      s =>
        `<circle cx="${x(count - 1).toFixed(1)}" cy="${y(s.values[count - 1]).toFixed(1)}" r="4" fill="${s.color}" stroke="#fff" stroke-width="1.5"/>`
    )
    .join('');

  const xLabels = labels
    .map(
      (l, i) =>
        `<text x="${x(i).toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.65">${esc(l)}</text>`
    )
    .join('');

  return `<svg class="crm-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Sales trend chart">
    <defs>
      <linearGradient id="crmArea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${first.color}" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="${first.color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${grid}${area}${lines}${dots}${xLabels}
  </svg>`;
}

function donut(segments: Array<{ label: string; value: number; color: string }>): string {
  const size = 200;
  const cx = 100;
  const cy = 100;
  const r = 72;
  const sw = 26;
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  let angle = -90;
  const arcs = segments
    .map(s => {
      const frac = (s.value / total) * 360;
      if (frac <= 0) return '';
      const end = angle + frac;
      const a1 = (angle * Math.PI) / 180;
      const a2 = (end * Math.PI) / 180;
      const x1 = (cx + r * Math.cos(a1)).toFixed(2);
      const y1 = (cy + r * Math.sin(a1)).toFixed(2);
      const x2 = (cx + r * Math.cos(a2)).toFixed(2);
      const y2 = (cy + r * Math.sin(a2)).toFixed(2);
      const large = frac > 180 ? 1 : 0;
      angle = end;
      return `<path d="M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}" fill="none" stroke="${s.color}" stroke-width="${sw}"/>`;
    })
    .join('');
  return `<svg class="crm-chart" viewBox="0 0 ${size} ${size}" role="img" aria-label="Lead sources">
    ${arcs}
    <text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">${IR(total)}</text>
    <text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.6">سرنخ</text>
  </svg>`;
}

// ============================================================================
// Cell helpers
// ============================================================================

function cellUser(name: string): string {
  const info = OWNER_INFO[name] ?? { ab: '؟', color: '#6c757d' };
  return `<span class="crm-cell-user"><span class="crm-av" style="background:${info.color}">${esc(info.ab)}</span><span>${esc(name)}</span></span>`;
}

function cellCompany(name: string, color: string): string {
  const ab = esc(name.slice(0, 2));
  return `<span class="crm-cell-user"><span class="crm-av" style="background:${color}">${ab}</span><span class="crm-cell-strong">${esc(name)}</span></span>`;
}

function cellStack(strong: string, sub: string): string {
  return `<span class="crm-cell-strong">${esc(strong)}</span><span class="crm-cell-sub">${esc(sub)}</span>`;
}

function cellIconText(icon: string, text: string): string {
  return `<span class="crm-cell-user"><i class="fa ${icon}"></i><span>${esc(text)}</span></span>`;
}

function money(m: number): string {
  return `${IR(m)} میلیون`;
}

// ============================================================================
// Grids (one per dashboard tab)
// ============================================================================

function leadsGrid(): HTMLElement {
  const columns: GridViewColumnDef[] = [
    { key: 'lead', header: 'سرنخ', type: 'html', value: r => cellStack(r.lead, r.company), sortable: true, width: 132 },
    { key: 'owner', header: 'کارشناس', type: 'html', value: r => cellUser(r.owner), width: 112 },
    { key: 'source', header: 'منبع', type: 'badge', badges: SOURCE_BADGES, sortable: true, width: 82 },
    { key: 'score', header: 'امتیاز', type: 'progress', max: 100, sortable: true, align: 'center', width: 130 },
    { key: 'stage', header: 'وضعیت', type: 'badge', badges: LEAD_STAGE_BADGES, sortable: true, width: 96 },
    { key: 'value', header: 'ارزش', value: r => r.value, formatter: v => money(Number(v)), sortable: true, align: 'left', width: 120, footer: rows => money(rows.reduce((s: number, r: LeadRow) => s + r.value, 0)) },
    { key: 'created', header: 'تاریخ ایجاد', sortable: true, align: 'center', width: 110 }
  ];
  const grid = new devinuxGridView({
    columns,
    rows: LEADS,
    rowKey: 'id',
    ...GRID_TEXTS,
    rtl: true,
    dir: 'rtl',
    compact: true,
    striped: true,
    hover: true,
    isFilterable: false,
    isColumnGrouping: false,
    isPaginational: true,
    pageSize: 6,
    emptyText: 'سرنخی یافت نشد',
    ariaLabel: 'جدول سرنخ‌ها'
  });
  return grid.render().get(0)!;
}

function dealsGrid(): HTMLElement {
  const columns: GridViewColumnDef[] = [
    { key: 'title', header: 'معامله', type: 'html', value: r => cellStack(r.title, r.customer), sortable: true, width: 150 },
    { key: 'amount', header: 'مبلغ', value: r => r.amount, formatter: v => money(Number(v)), sortable: true, align: 'left', width: 120, footer: rows => money(rows.reduce((s: number, r: DealRow) => s + r.amount, 0)) },
    { key: 'stage', header: 'مرحله', type: 'badge', badges: DEAL_STAGE_BADGES, sortable: true, width: 112 },
    { key: 'probability', header: 'احتمال', type: 'progress', max: 100, sortable: true, align: 'center', width: 140 },
    { key: 'owner', header: 'کارشناس', type: 'html', value: r => cellUser(r.owner), width: 112 },
    { key: 'closeDate', header: 'تاریخ بستن', sortable: true, align: 'center', width: 114 }
  ];
  const grid = new devinuxGridView({
    columns,
    rows: DEALS,
    rowKey: 'id',
    ...GRID_TEXTS,
    rtl: true,
    dir: 'rtl',
    compact: true,
    isFilterable: false,
    isColumnGrouping: false,
    isPaginational: true,
    pageSize: 6,
    emptyText: 'معامله‌ای یافت نشد',
    ariaLabel: 'جدول معاملات'
  });
  return grid.render().get(0)!;
}

function customersGrid(): HTMLElement {
  const columns: GridViewColumnDef[] = [
    { key: 'company', header: 'شرکت', type: 'html', value: r => cellCompany(r.company, r.companyColor), sortable: true, width: 148 },
    { key: 'industry', header: 'صنعت', type: 'badge', badges: { 'فناوری اطلاعات': 'info', 'نرم‌افزار': 'info', 'صنعتی': 'muted' }, sortable: true, width: 120 },
    { key: 'city', header: 'شهر', sortable: true, width: 76 },
    { key: 'tier', header: 'سطح', type: 'badge', badges: TIER_BADGES, sortable: true, align: 'center', width: 88 },
    { key: 'revenue', header: 'درآمد سالانه', value: r => r.revenue, formatter: v => money(Number(v)), sortable: true, align: 'left', width: 140, footer: rows => money(rows.reduce((s: number, r: CustomerRow) => s + r.revenue, 0)) },
    { key: 'status', header: 'وضعیت', type: 'badge', badges: CUSTOMER_STATUS_BADGES, sortable: true, align: 'center', width: 96 },
    { key: 'score', header: 'رضایت', type: 'rating', max: 5, sortable: true, align: 'center', width: 130 }
  ];
  const grid = new devinuxGridView({
    columns,
    rows: CUSTOMERS,
    rowKey: 'id',
    ...GRID_TEXTS,
    rtl: true,
    dir: 'rtl',
    compact: true,
    isFilterable: false,
    isColumnGrouping: false,
    isPaginational: true,
    pageSize: 5,
    emptyText: 'مشتری‌ای یافت نشد',
    ariaLabel: 'جدول مشتریان'
  });
  return grid.render().get(0)!;
}

function activitiesGrid(): HTMLElement {
  const columns: GridViewColumnDef[] = [
    { key: 'type', header: 'نوع', type: 'html', value: r => cellIconText(r.icon, r.type), sortable: true },
    { key: 'subject', header: 'موضوع', type: 'html', value: r => cellStack(r.subject, r.related), sortable: true },
    { key: 'owner', header: 'کارشناس', type: 'html', value: r => cellUser(r.owner) },
    { key: 'due', header: 'سررسید', sortable: true, align: 'center' },
    { key: 'status', header: 'وضعیت', type: 'badge', badges: ACTIVITY_STATUS_BADGES, sortable: true, align: 'center' }
  ];
  const grid = new devinuxGridView({
    columns,
    rows: ACTIVITIES,
    rowKey: 'id',
    ...GRID_TEXTS,
    rtl: true,
    dir: 'rtl',
    compact: true,
    isFilterable: false,
    isColumnGrouping: false,
    isPaginational: true,
    pageSize: 5,
    emptyText: 'فعالیتی یافت نشد',
    ariaLabel: 'جدول فعالیت‌ها'
  });
  return grid.render().get(0)!;
}

function invoicesGrid(): HTMLElement {
  const columns: GridViewColumnDef[] = [
    { key: 'number', header: 'شمارهٔ فاکتور', sortable: true, width: 128 },
    { key: 'customer', header: 'مشتری', sortable: true, width: 104 },
    { key: 'amount', header: 'مبلغ', value: r => r.amount, formatter: v => money(Number(v)), sortable: true, align: 'left', width: 120, footer: rows => money(rows.reduce((s: number, r: InvoiceRow) => s + r.amount, 0)) },
    { key: 'issued', header: 'تاریخ صدور', sortable: true, align: 'center', width: 112 },
    { key: 'due', header: 'مهلت پرداخت', sortable: true, align: 'center', width: 130 },
    { key: 'status', header: 'وضعیت', type: 'badge', badges: INVOICE_STATUS_BADGES, sortable: true, align: 'center', width: 92 }
  ];
  const grid = new devinuxGridView({
    columns,
    rows: INVOICES,
    rowKey: 'id',
    ...GRID_TEXTS,
    rtl: true,
    dir: 'rtl',
    compact: true,
    isFilterable: false,
    isColumnGrouping: false,
    isPaginational: true,
    pageSize: 6,
    emptyText: 'فاکتوری یافت نشد',
    ariaLabel: 'جدول فاکتورها'
  });
  return grid.render().get(0)!;
}

// ============================================================================
// Card helper
// ============================================================================

function card(opts: {
  title?: string;
  sub?: string;
  icon?: string;
  tools?: HTMLElement[];
  body: HTMLElement;
  className?: string;
}): HTMLElement {
  const section = el('section', 'crm-panel crm-card' + (opts.className ? ' ' + opts.className : ''));
  if (opts.title) {
    const head = el('div', 'crm-card__head');
    const titles = el('div');
    titles.appendChild(el('h3', 'crm-card__title', (opts.icon ? `<i class="fa ${opts.icon}"></i>` : '') + esc(opts.title)));
    if (opts.sub) titles.appendChild(el('p', 'crm-card__sub', esc(opts.sub)));
    head.appendChild(titles);
    if (opts.tools && opts.tools.length) {
      const tools = el('div', 'crm-card__tools');
      opts.tools.forEach(t => tools.appendChild(t));
      head.appendChild(tools);
    }
    section.appendChild(head);
  }
  const body = el('div', 'crm-card__body');
  body.appendChild(opts.body);
  section.appendChild(body);
  return section;
}

// ============================================================================
// Toast (routed through NotifyCenter)
// ============================================================================

const notifyCenter = new devinuxNotifyCenter({
  vertical: 'far',
  horizontal: 'far',
  type: 'success',
  source: 'system',
  timeout: 2400,
  interval: 50,
  progress: true,
  isClosable: true,
  maxVisible: 3,
  pauseOnHover: true,
  rtl: true,
  dir: 'rtl',
  ariaLabel: 'اعلان‌های سیستم',
  className: 'crm-notifycenter'
});

function toast(message: string): void {
  notifyCenter.success(message, { timeout: 2400 });
}

// ============================================================================
// Theme toggle
// ============================================================================

function themeButton(): HTMLButtonElement {
  const button = el('button', 'crm-iconbtn');
  button.type = 'button';
  const sync = (): void => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    button.innerHTML = `<i class="fa ${dark ? 'fa-sun' : 'fa-moon'}"></i>`;
    button.title = dark ? 'پوستهٔ روشن' : 'پوستهٔ تیره';
    button.setAttribute('aria-label', button.title);
  };
  button.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    sync();
  });
  sync();
  return button;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map(ch => ch + ch).join('') : value;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function applyAccent(name: string, hex?: string): void {
  const root = document.documentElement;
  if (name === 'custom' && hex) {
    const { r, g, b } = hexToRgb(hex);
    root.style.setProperty('--color-primary', hex);
    root.style.setProperty('--primary', hex);
    root.style.setProperty('--accent-fg', hex);
    root.style.setProperty('--color-primary-text', hex);
    root.style.setProperty('--primary-soft', 'rgba(' + r + ', ' + g + ', ' + b + ', 0.12)');
    root.removeAttribute('data-accent');
    localStorage.setItem('accent', 'custom');
    localStorage.setItem('accent-custom', hex);
  } else {
    root.style.removeProperty('--color-primary');
    root.style.removeProperty('--primary');
    root.style.removeProperty('--accent-fg');
    root.style.removeProperty('--color-primary-text');
    root.style.removeProperty('--primary-soft');
    root.setAttribute('data-accent', name);
    localStorage.setItem('accent', name);
    localStorage.removeItem('accent-custom');
  }
}

function initAccent(): void {
  const saved = localStorage.getItem('accent') || 'blue';
  const custom = localStorage.getItem('accent-custom');
  if (saved === 'custom' && custom) applyAccent('custom', custom);
  else applyAccent(saved);
}

function accentButton(): HTMLElement {
  const button = el('button', 'crm-iconbtn');
  button.type = 'button';
  button.innerHTML = '<i class="fa fa-droplet" aria-hidden="true"></i>';
  button.title = 'تغییر رنگپردازی';
  button.setAttribute('aria-label', button.title);

  const menu = el('div', 'crm-accent-menu');
  menu.style.cssText = 'position:absolute;top:calc(100%+6px);inset-inline-end:0;z-index:70;display:none;flex-direction:column;gap:6px;min-width:150px;padding:8px;border:1px solid var(--border);border-radius:12px;background:var(--surface);box-shadow:var(--shadow);';

  const accents = [['blue','Blue'],['emerald','Emerald'],['violet','Violet'],['rose','Rose'],['amber','Amber'],['sky','Sky']];
  accents.forEach(([name, label]) => {
    const opt = el('button');
    opt.type = 'button';
    opt.style.cssText = 'display:flex;align-items:center;gap:8px;width:100%;appearance:none;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--text);font:inherit;font-size:0.78rem;font-weight:500;padding:7px 9px;cursor:pointer;';
    const sw = el('span'); sw.style.cssText='width:18px;height:18px;flex:none;border-radius:6px;border:1px solid rgba(0,0,0,0.12);background:'+(name==='blue'?'#0d6efd': name==='emerald'?'#0ca678': name==='violet'?'#7048e8': name==='rose'?'#e64980': name==='amber'?'#e8590c':'#0b7285')+';';
    const span = el('span', '', label);
    opt.appendChild(sw); opt.appendChild(span);
    opt.addEventListener('click', () => { applyAccent(name); menu.style.display='none'; });
    menu.appendChild(opt);
  });

  const customWrap = el('div');
  customWrap.style.cssText='display:flex;align-items:center;gap:6px;margin-top:4px;padding:7px 9px;border-top:1px solid var(--border);font-size:0.78rem;color:var(--muted);';
  const inp = el('input');
  inp.type='color'; inp.value='#0d6efd';
  inp.style.cssText='width:26px;height:26px;padding:0;border:1px solid var(--border);border-radius:8px;background:transparent;cursor:pointer;';
  const cl = el('span','','Custom');
  customWrap.appendChild(inp); customWrap.appendChild(cl);
  inp.addEventListener('input', () => { applyAccent('custom', inp.value); menu.style.display='none'; });
  menu.appendChild(customWrap);

  const wrap = el('div','crm-accent-wrap');
  wrap.style.cssText='position:relative;display:inline-block;';
  wrap.appendChild(button); wrap.appendChild(menu);
  button.addEventListener('click', () => { menu.style.display = menu.style.display === 'none' ? 'flex' : 'none'; });
  document.addEventListener('click', (event: MouseEvent) => { if (!wrap.contains(event.target as Node)) menu.style.display='none'; });

  initAccent();
  return wrap;
}


// ============================================================================
// Menu bar
// ============================================================================

function menuItems(): MenuBarItem[] {
  return [
    {
      key: 'file',
      title: 'پرونده',
      icon: 'fa-file',
      items: [
        { key: 'new-lead', title: 'سرنخ جدید', icon: 'fa-user-plus', description: 'افزودن سرنخ به قیف فروش', shortcut: 'Ctrl+N', onClick: () => openNewLead() },
        { key: 'new-deal', title: 'معاملهٔ جدید', icon: 'fa-handshake', description: 'ایجاد یک فرصت فروش', shortcut: 'Ctrl+D', onClick: () => toast('فرم معاملهٔ جدید باز شد') },
        { key: 'new-customer', title: 'مشتری جدید', icon: 'fa-building', description: 'ثبت حساب مشتری', shortcut: 'Ctrl+M', onClick: () => toast('فرم مشتری جدید باز شد') },
        { line: true },
        { key: 'import', title: 'ورود داده', icon: 'fa-file-import', onClick: () => toast('داده‌ها از فایل CSV خوانده شد') },
        { key: 'export', title: 'خروجی داده', icon: 'fa-file-export', onClick: () => toast('خروجی اکسل آماده شد') },
        { line: true },
        { key: 'exit', title: 'خروج', icon: 'fa-right-from-bracket', shortcut: 'Alt+F4', disabled: true }
      ]
    },
    {
      title: 'ویرایش',
      icon: 'fa-pen-to-square',
      items: [
        { title: 'واگرد', icon: 'fa-rotate-left', shortcut: 'Ctrl+Z' },
        { title: 'ازنو', icon: 'fa-rotate-right', shortcut: 'Ctrl+Y' },
        { line: true },
        { title: 'تنظیمات', icon: 'fa-gear', shortcut: 'Ctrl+,' }
      ]
    },
    {
      title: 'نمایش',
      icon: 'fa-table-columns',
      items: [
        { title: 'نمای کلی', icon: 'fa-gauge-high', onClick: () => toast('نمای کلی') },
        { title: 'تحلیل فروش', icon: 'fa-chart-line' },
        { title: 'قیف فروش', icon: 'fa-filter' },
        { line: true },
        { title: 'حالت فشرده', icon: 'fa-list', checkable: true, checked: true, onClick: () => toast('حالت فشرده تغییر کرد') },
        { title: 'تمام‌صفحه', icon: 'fa-expand', shortcut: 'F11' }
      ]
    },
    {
      title: 'گزارش‌ها',
      icon: 'fa-file-lines',
      items: [
        { title: 'گزارش فروش ماهانه', icon: 'fa-calendar-days' },
        { title: 'عملکرد کارشناسان', icon: 'fa-users' },
        { line: true },
        { title: 'صدور PDF', icon: 'fa-file-pdf', onClick: () => toast('فایل PDF آمادهٔ دانلود است') },
        { title: 'خروجی اکسل', icon: 'fa-file-excel', onClick: () => toast('فایل اکسل آمادهٔ دانلود است') }
      ]
    },
    {
      title: 'راهنما',
      icon: 'fa-circle-question',
      items: [
        { title: 'راهنمای کاربر', icon: 'fa-book' },
        { title: 'میان‌برهای صفحه‌کلید', icon: 'fa-keyboard' },
        { line: true },
        { title: 'دربارهٔ DemiCRM', icon: 'fa-circle-info', onClick: () => toast('DemiCRM · دموی Devinux UI Toolkit') }
      ]
    }
  ];
}

// ============================================================================
// New lead modal
// ============================================================================

function openNewLead(): void {
  if (!newLeadModal) {
    const form = el('div', 'crm-form');

    const field = (label: string, control: HTMLElement, full = false): HTMLElement => {
      const wrap = el('div', 'crm-field' + (full ? ' crm-form__full' : ''));
      wrap.appendChild(el('span', 'crm-field__label', esc(label)));
      wrap.appendChild(control);
      return wrap;
    };

    const nameBox = new devinuxTextBox({ placeholder: 'مثلاً: شرکت پارس‌صنعت', rtl: true, dir: 'rtl' });
    const personBox = new devinuxTextBox({ placeholder: 'نام و نام خانوادگی رابط', rtl: true, dir: 'rtl' });
    const phoneBox = new devinuxTextBox({ type: 'tel', placeholder: '۰۹۱۲۳۴۵۶۷۸۹', rtl: true, dir: 'rtl' });
    const valueBox = new devinuxTextBox({ type: 'number', placeholder: 'ارزش تخمینی به میلیون تومان', rtl: true, dir: 'rtl' });
    const sourceBox = new devinuxComboBox({ items: [{ label: 'وبسایت', value: 'web' }, { label: 'کمپین تبلیغاتی', value: 'campaign' }, { label: 'نمایشگاه', value: 'expo' }, { label: 'معرفی مشتری', value: 'referral' }], placeholder: 'منبع سرنخ', rtl: true, dir: 'rtl' });
    const ownerBox = new devinuxComboBox({ items: Object.keys(OWNER_INFO).map(name => ({ label: name, value: name })), placeholder: 'کارشناس مسئول', rtl: true, dir: 'rtl' });
    const priority = new devinuxRadioBoxList({ inline: true, rtl: true, dir: 'rtl', name: 'crm-priority', items: [{ label: 'کم', value: 'low' }, { label: 'متوسط', value: 'mid' }, { label: 'زیاد', value: 'high' }], selectedValue: 'mid' });
    const tags = new devinuxCheckBoxList({ inline: true, rtl: true, dir: 'rtl', items: [{ label: 'سازمانی', value: 'ent' }, { label: 'داغ', value: 'hot', checked: true }, { label: 'بودجه تأییدشده', value: 'budget' }, { label: 'نیازمند پیگیری', value: 'follow' }] });

    form.appendChild(field('نام شرکت / سرنخ', nameBox.render().get(0)!, true));
    form.appendChild(field('رابط', personBox.render().get(0)!));
    form.appendChild(field('شمارهٔ تماس', phoneBox.render().get(0)!));
    form.appendChild(field('منبع', sourceBox.render().get(0)!));
    form.appendChild(field('کارشناس مسئول', ownerBox.render().get(0)!));
    form.appendChild(field('ارزش تخمینی', valueBox.render().get(0)!));
    form.appendChild(field('اولویت', priority.render().get(0)!));
    form.appendChild(field('برچسب‌ها', tags.render().get(0)!));

    const note = el('div', 'crm-note crm-form__full', '<i class="fa fa-circle-info"></i><span>سرنخ پس از ثبت به‌صورت خودکار در قیف فروش قرار می‌گیرد و به کارشناس انتخاب‌شده اختصاص می‌یابد.</span>');
    form.appendChild(note);

    newLeadModal = devinuxPage.modal({
      title: 'افزودن سرنخ جدید',
      icon: 'user-plus',
      width: 640,
      rtl: true,
      dir: 'rtl',
      content: form,
      footerAlign: 'end',
      buttons: [
        { label: 'انصراف', variant: 'ghost', onClick: () => newLeadModal?.close() },
        { label: 'ذخیرهٔ سرنخ', variant: 'primary', icon: 'check', onClick: () => { toast('سرنخ جدید با موفقیت ثبت شد'); newLeadModal?.close(); } }
      ]
    });
  }
  newLeadModal.open();
}

// ============================================================================
// Top bar
// ============================================================================

function topbar(): HTMLElement {
  const bar = el('header', 'crm-topbar');
  const inner = el('div', 'crm-topbar__inner');

  const brand = el('a', 'crm-brand');
  brand.href = 'index.html';
  brand.appendChild(el('span', 'crm-brand__mark', 'D'));
  const brandText = el('span', 'crm-brand__text');
  brandText.appendChild(el('span', 'crm-brand__name', 'DemiCRM'));
  brandText.appendChild(el('span', 'crm-brand__sub', 'دموی داشبورد Devinux'));
  brand.appendChild(brandText);
  inner.appendChild(brand);

  const menuWrap = el('div', 'crm-topbar__menu');
  const menu = new devinuxMenuBar({
    rtl: true,
    dir: 'rtl',
    openOnHover: true,
    shortcuts: true,
    items: menuItems(),
    onSelect: item => toast(`انتخاب شد: ${item.title ?? ''}`),
    onShortcut: item => toast(`میان‌بر: ${item.title ?? ''}`)
  });
  menuWrap.appendChild(menu.render().get(0)!);
  inner.appendChild(menuWrap);

  const searchWrap = el('div', 'crm-topbar__search');
  const search = new devinuxTextBox({
    type: 'search',
    placeholder: 'جست‌وجوی مشتری، معامله یا سرنخ…',
    rtl: true,
    dir: 'rtl'
  });
  searchWrap.appendChild(search.render().get(0)!);
  inner.appendChild(searchWrap);

  const tools = el('div', 'crm-topbar__tools');
  const addBtn = new devinuxButton({ label: 'سرنخ جدید', icon: 'plus', variant: 'primary', size: 'sm', onClick: () => openNewLead() });
  tools.appendChild(addBtn.render().get(0)!);

  const bell = el('button', 'crm-iconbtn');
  bell.type = 'button';
  bell.title = 'اعلان‌ها';
  bell.setAttribute('aria-label', 'اعلان‌ها');
  bell.innerHTML = '<i class="fa fa-bell"></i><span class="crm-iconbtn__dot"></span>';
  bell.addEventListener('click', () => toast('۳ اعلان خوانده‌نشده دارید'));
  tools.appendChild(bell);

  tools.appendChild(themeButton());
  tools.appendChild(accentButton());

  const user = el('div', 'crm-user');
  user.appendChild(el('span', 'crm-avatar', 'م.ر'));
  const userMeta = el('div', 'crm-user__meta');
  userMeta.appendChild(el('span', 'crm-user__name', 'مریم رحیمی'));
  userMeta.appendChild(el('span', 'crm-user__role', 'مدیر فروش'));
  user.appendChild(userMeta);
  tools.appendChild(user);

  inner.appendChild(tools);
  bar.appendChild(inner);
  return bar;
}

// ============================================================================
// Sidebar
// ============================================================================

const NAV_ITEMS: Array<{ label: string; icon: string; badge?: string }> = [
  { label: 'نمای کلی', icon: 'fa-gauge-high' },
  { label: 'سرنخ‌ها', icon: 'fa-user-plus', badge: '۳۸۶' },
  { label: 'معاملات', icon: 'fa-handshake', badge: '۱۲۴' },
  { label: 'مشتریان', icon: 'fa-users' },
  { label: 'فاکتورها', icon: 'fa-file-invoice-dollar' },
  { label: 'فعالیت‌ها', icon: 'fa-list-check' },
  { label: 'تیم فروش', icon: 'fa-user-tie' },
  { label: 'گزارش‌ها', icon: 'fa-chart-pie' },
  { label: 'تنظیمات', icon: 'fa-gear' }
];

function sidebar(): HTMLElement {
  const aside = el('aside', 'crm-sidebar');

  const navPanel = el('div', 'crm-panel crm-sidebar__nav');
  navPanel.appendChild(el('div', 'crm-sidebar__title', 'منوی اصلی'));

  NAV_ITEMS.forEach((entry, index) => {
    const button = el('button', 'crm-navitem' + (index === 0 ? ' is-active' : ''));
    button.type = 'button';
    button.innerHTML =
      `<i class="fa ${entry.icon}"></i><span>${esc(entry.label)}</span>` +
      (entry.badge ? `<span class="crm-navitem__badge">${esc(entry.badge)}</span>` : '');
    button.addEventListener('click', () => {
      navPanel.querySelectorAll('.crm-navitem').forEach(node => node.classList.remove('is-active'));
      button.classList.add('is-active');
      toast(`بخش «${entry.label}»`);
    });
    navPanel.appendChild(button);
  });
  aside.appendChild(navPanel);

  const foot = el('div', 'crm-panel crm-sidebar__foot');
  const report = new devinuxButton({ label: 'صدور گزارش فروش', icon: 'file-export', variant: 'outline', size: 'sm', fullWidth: true, onClick: () => toast('گزارش فروش در حال ساخت است') });
  foot.appendChild(report.render().get(0)!);
  aside.appendChild(foot);

  return aside;
}

// ============================================================================
// Filter bar
// ============================================================================

function comboField(label: string, items: ComboBoxItem[], selected: string, onChange: (value: string) => void): HTMLElement {
  const wrap = el('div', 'crm-field');
  wrap.appendChild(el('span', 'crm-field__label', esc(label)));
  const box = new devinuxComboBox({
    items,
    selectedValue: selected,
    rtl: true,
    dir: 'rtl',
    ariaLabel: label,
    onChange: value => onChange(value)
  });
  wrap.appendChild(box.render().get(0)!);
  return wrap;
}

function filtersPanel(): HTMLElement {
  const panel = el('section', 'crm-panel crm-filters');

  panel.appendChild(comboField('بازهٔ زمانی', [{ label: 'امروز', value: 'today' }, { label: 'این هفته', value: 'week' }, { label: 'این ماه', value: 'month' }, { label: 'این فصل', value: 'quarter' }, { label: 'امسال', value: 'year' }], 'month', v => toast(`بازهٔ زمانی: ${v}`)));

  panel.appendChild(comboField('کارشناس فروش', [{ label: 'همهٔ کارشناسان', value: 'all' }, ...Object.keys(OWNER_INFO).map(n => ({ label: n, value: n }))], 'all', v => toast(v === 'all' ? 'نمایش همهٔ کارشناسان' : `کارشناس: ${v}`)));

  panel.appendChild(comboField('منبع سرنخ', [{ label: 'همهٔ منابع', value: 'all' }, { label: 'وبسایت', value: 'web' }, { label: 'کمپین تبلیغاتی', value: 'campaign' }, { label: 'نمایشگاه', value: 'expo' }, { label: 'معرفی مشتری', value: 'referral' }], 'all', v => toast(v === 'all' ? 'همهٔ منابع' : `منبع: ${v}`)));

  panel.appendChild(comboField('شعبه', [{ label: 'همهٔ شعبه‌ها', value: 'all' }, { label: 'تهران', value: 'tehran' }, { label: 'اصفهان', value: 'isfahan' }, { label: 'شیراز', value: 'shiraz' }, { label: 'مشهد', value: 'mashhad' }], 'all', v => toast(v === 'all' ? 'همهٔ شعبه‌ها' : `شعبه: ${v}`)));

  const searchWrap = el('div', 'crm-field');
  searchWrap.appendChild(el('span', 'crm-field__label', 'جست‌وجو'));
  const search = new devinuxTextBox({ type: 'search', placeholder: 'نام مشتری یا شمارهٔ فاکتور…', rtl: true, dir: 'rtl' });
  searchWrap.appendChild(search.render().get(0)!);
  panel.appendChild(searchWrap);

  return panel;
}

// ============================================================================
// KPI row
// ============================================================================

function kpiCard(kpi: Kpi): HTMLElement {
  const cardEl = el('div', 'crm-panel crm-kpi');
  cardEl.style.setProperty('--kpi-color', kpi.color);

  const top = el('div', 'crm-kpi__top');
  top.appendChild(el('span', 'crm-kpi__label', esc(kpi.label)));
  top.appendChild(el('span', 'crm-kpi__icon', `<i class="fa ${kpi.icon}"></i>`));
  cardEl.appendChild(top);

  cardEl.appendChild(el('div', 'crm-kpi__value', `${kpi.value}${kpi.suffix ? ` <small>${esc(kpi.suffix)}</small>` : ''}`));

  const foot = el('div', 'crm-kpi__foot');
  const arrow = kpi.dir === 'up' ? 'fa-arrow-trend-up' : kpi.dir === 'down' ? 'fa-arrow-trend-down' : 'fa-minus';
  foot.appendChild(el('span', `crm-delta crm-delta--${kpi.dir}`, `<i class="fa ${arrow}"></i> ${esc(kpi.delta)}`));
  foot.insertAdjacentHTML('beforeend', sparkline(kpi.spark, kpi.color));
  cardEl.appendChild(foot);

  return cardEl;
}

// ============================================================================
// Sales chart card
// ============================================================================

function refreshChart(): void {
  if (!chartHost || !legendHost) return;
  const data = RANGES[chartState.range];
  const series = data.series.filter(s => chartState.series.includes(s.key));

  if (!series.length) {
    chartHost.innerHTML = '<div class="crm-note" style="margin:8px 0"><i class="fa fa-circle-info"></i><span>برای نمایش نمودار حداقل یک سری داده را فعال کنید.</span></div>';
    legendHost.innerHTML = '';
    return;
  }

  chartHost.innerHTML = lineChart(data.labels, series);
  legendHost.innerHTML = series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('');
}

function salesCard(): HTMLElement {
  const body = el('div');
  chartHost = el('div');
  legendHost = el('div', 'crm-legend');
  body.appendChild(chartHost);
  body.appendChild(legendHost);

  const rangeBox = new devinuxRadioBoxList({
    inline: true,
    rtl: true,
    dir: 'rtl',
    name: 'crm-range',
    items: [{ label: 'هفته', value: 'week' }, { label: 'ماه', value: 'month' }, { label: 'فصل', value: 'quarter' }],
    selectedValue: 'month',
    onChange: value => { chartState.range = value as RangeKey; refreshChart(); }
  });

  const seriesBox = new devinuxCheckBoxList({
    inline: true,
    rtl: true,
    dir: 'rtl',
    items: [{ label: 'فروش', value: 'sales', checked: true }, { label: 'هدف', value: 'target', checked: true }],
    onChange: values => { chartState.series = values; refreshChart(); }
  });

  const tools = [rangeBox.render().get(0)!, seriesBox.render().get(0)!];

  const section = card({
    title: 'روند فروش در برابر هدف',
    sub: 'مقایسهٔ درآمد واقعی با هدف تعیین‌شده (به میلیون تومان)',
    icon: 'fa-chart-line',
    tools,
    body
  });

  refreshChart();
  return section;
}

// ============================================================================
// Tabs card
// ============================================================================

function tabsCard(): HTMLElement {
  const body = el('div');
  const tabs = new devinuxTabControl({
    rtl: true,
    dir: 'rtl',
    size: 'md',
    lazy: true,
    keepAlive: true,
    items: [
      { id: 'leads', label: 'سرنخ‌ها', icon: 'fa-user-plus', content: leadsGrid() },
      { id: 'deals', label: 'معاملات', icon: 'fa-handshake', content: dealsGrid() },
      { id: 'customers', label: 'مشتریان', icon: 'fa-users', content: customersGrid() },
      { id: 'activities', label: 'فعالیت‌ها', icon: 'fa-list-check', content: activitiesGrid() },
      { id: 'invoices', label: 'فاکتورها', icon: 'fa-file-invoice-dollar', content: invoicesGrid() }
    ]
  });
  body.appendChild(tabs.render().get(0)!);

  return card({
    title: 'پایپلاین و پرونده‌ها',
    sub: 'مرتب‌سازی، صفحه‌بندی و مجموع ستون‌ها روی همهٔ جدول‌ها فعال است',
    icon: 'fa-table',
    body,
    className: 'crm-tabs'
  });
}

// ============================================================================
// Side widgets
// ============================================================================

function funnelCard(): HTMLElement {
  const body = el('div', 'crm-funnel');
  const max = FUNNEL[0].count;
  FUNNEL.forEach(stage => {
    const row = el('div', 'crm-funnel__row');
    const meta = el('div', 'crm-funnel__meta');
    meta.appendChild(el('b', '', esc(stage.label)));
    meta.appendChild(el('span', '', IR(stage.count)));
    row.appendChild(meta);
    const track = el('div', 'crm-funnel__track');
    const fill = el('div', 'crm-funnel__fill');
    fill.style.width = `${Math.round((stage.count / max) * 100)}%`;
    fill.style.background = stage.color;
    track.appendChild(fill);
    row.appendChild(track);
    body.appendChild(row);
  });

  const sourceBody = el('div');
  sourceBody.appendChild(el('div', '', donut(SOURCES)));
  const legend = el('div', 'crm-donut-legend');
  const total = SOURCES.reduce((s, x) => s + x.value, 0);
  SOURCES.forEach(s => {
    const row = el('div', 'crm-donut-row');
    row.appendChild(el('i', '', ''));
    const dot = row.querySelector('i') as HTMLElement;
    dot.style.background = s.color;
    row.appendChild(el('span', '', esc(s.label)));
    row.appendChild(el('b', '', `${Math.round((s.value / total) * 100)}٪`));
    legend.appendChild(row);
  });
  sourceBody.appendChild(legend);

  const combined = el('div');
  combined.appendChild(card({ title: 'قیف فروش', sub: 'مراحل تبدیل سرنخ تا بستن معامله', icon: 'fa-filter', body }));
  combined.appendChild(card({ title: 'منابع سرنخ', sub: 'سهم هر کانال جذب', icon: 'fa-chart-pie', body: sourceBody }));
  combined.className = 'crm-col';

  return combined;
}

function tasksCard(): HTMLElement {
  const body = el('div');
  taskList = new devinuxListBox({
    mode: 'multi',
    pageSize: 4,
    isFilterable: true,
    filterPlaceholder: 'فیلتر کارها…',
    showCheckbox: true,
    ...LIST_TEXTS,
    rtl: true,
    dir: 'rtl',
    items: TASKS,
    selectedValues: ['t1', 't3'],
    ariaLabel: 'کارهای امروز',
    onChange: values => toast(`${IR(values.length)} کار انتخاب شد`)
  });
  body.appendChild(taskList.render().get(0)!);

  const urgent = new devinuxCheckBox({
    label: 'فقط کارهای فوری',
    rtl: true,
    dir: 'rtl',
    onChange: () => {
      taskList?.setItems(urgent.getChecked() ? URGENT_TASKS : TASKS);
    }
  });

  const tools = [urgent.render().get(0)!];
  return card({ title: 'کارهای امروز', sub: 'کارهای در دست اقدام تیم فروش', icon: 'fa-list-check', tools, body });
}

function productsCard(): HTMLElement {
  const body = el('div', 'crm-rows');
  const max = Math.max(...PRODUCTS.map(p => p.sales));
  PRODUCTS.forEach(p => {
    const row = el('div', 'crm-row');
    const top = el('div', 'crm-row__top');
    top.appendChild(el('span', 'crm-row__name', esc(p.name)));
    top.appendChild(el('span', 'crm-row__meta', money(p.sales)));
    row.appendChild(top);
    const bar = el('div', 'crm-bar');
    const fill = el('span', 'crm-bar__fill');
    fill.style.width = `${Math.round((p.sales / max) * 100)}%`;
    fill.style.background = p.color;
    bar.appendChild(fill);
    row.appendChild(bar);
    body.appendChild(row);
  });
  return card({ title: 'محصولات پرفروش', sub: 'فروش دورهٔ جاری به میلیون تومان', icon: 'fa-box-open', body });
}

function repsCard(): HTMLElement {
  const body = el('div', 'crm-reps');
  REPS.forEach(rep => {
    const row = el('div', 'crm-rep');
    row.appendChild(el('span', 'crm-av', esc(rep.ab)));
    const av = row.querySelector('.crm-av') as HTMLElement;
    av.style.background = rep.color;

    const meta = el('div', 'crm-rep__meta');
    meta.appendChild(el('span', 'crm-rep__name', esc(rep.name)));
    const bar = el('div', 'crm-rep__bar');
    const fill = el('i');
    fill.style.width = `${Math.min(100, Math.round((rep.revenue / rep.quota) * 100))}%`;
    fill.style.background = rep.color;
    bar.appendChild(fill);
    meta.appendChild(bar);
    row.appendChild(meta);

    const val = el('div', 'crm-rep__val');
    val.appendChild(el('b', '', money(rep.revenue)));
    val.appendChild(el('span', '', `${IR(rep.deals)} معامله`));
    row.appendChild(val);
    body.appendChild(row);
  });
  return card({ title: 'عملکرد کارشناسان', sub: 'تحقق سهمیهٔ فروش هر کارشناس', icon: 'fa-user-tie', body });
}

function campaignCard(): HTMLElement {
  const body = el('div');

  const slideA = el('div', 'crm-slide crm-slide--a');
  slideA.appendChild(el('span', 'crm-slide__eyebrow', 'کمپین فعال'));
  slideA.appendChild(el('span', 'crm-slide__title', '۲۰٪ تخفیف پکیج سازمانی'));
  slideA.appendChild(el('span', 'crm-slide__text', 'تا پایان ماه برای قراردادهای سالانه.'));

  const slideB = el('div', 'crm-slide crm-slide--b');
  slideB.appendChild(el('span', 'crm-slide__eyebrow', 'وبینار'));
  slideB.appendChild(el('span', 'crm-slide__title', 'نمایش زندهٔ ماژول تحلیل داده'));
  slideB.appendChild(el('span', 'crm-slide__text', 'سه‌شنبه ساعت ۱۱:۰۰ · ثبت‌نام آزاد.'));

  const slideC = el('div', 'crm-slide crm-slide--c');
  slideC.appendChild(el('span', 'crm-slide__eyebrow', 'یادآوری'));
  slideC.appendChild(el('span', 'crm-slide__title', '۳۲ سرنخ بدون پیگیری'));
  slideC.appendChild(el('span', 'crm-slide__text', 'برای جلوگیری از ریزش، امروز سرنخ‌ها را پیگیری کنید.'));

  const slides: SliderItem[] = [{ content: slideA }, { content: slideB }, { content: slideC }];

  const slider = new devinuxSlider({
    items: slides,
    height: 168,
    radius: 14,
    rtl: true,
    dir: 'rtl',
    autoplay: true,
    interval: 4200,
    progress: true,
    arrows: true,
    bullets: true,
    className: 'crm-campaign',
    ariaLabel: 'کمپین‌های فعال'
  });
  body.appendChild(slider.render().get(0)!);
  return card({ title: 'کمپین‌ها و یادآوری‌ها', sub: 'پیام‌های تبلیغاتی و اعلان‌های داخلی', icon: 'fa-bullhorn', body });
}

function feedCard(): HTMLElement {
  const body = el('div', 'crm-feed');
  FEED.forEach(item => {
    const row = el('div', 'crm-feed__item');
    row.style.setProperty('--feed-color', item.color);
    row.appendChild(el('span', 'crm-feed__icon', `<i class="fa ${item.icon}"></i>`));
    const wrap = el('div', 'crm-feed__body');
    wrap.appendChild(el('span', 'crm-feed__text', item.text));
    wrap.appendChild(el('span', 'crm-feed__time', esc(item.time)));
    row.appendChild(wrap);
    body.appendChild(row);
  });
  return card({ title: 'فعالیت‌های اخیر', sub: 'آخرین رویدادهای تیم و سیستم', icon: 'fa-clock-rotate-left', body });
}

// ============================================================================
// Body assembly
// ============================================================================

function cols(): HTMLElement {
  const grid = el('div', 'crm-cols');

  const mainCol = el('div', 'crm-col');
  mainCol.appendChild(salesCard());
  mainCol.appendChild(tabsCard());
  mainCol.appendChild(tasksCard());
  mainCol.appendChild(feedCard());

  const sideCol = el('div', 'crm-col');
  sideCol.appendChild(funnelCard());
  sideCol.appendChild(productsCard());
  sideCol.appendChild(repsCard());
  sideCol.appendChild(campaignCard());

  grid.appendChild(mainCol);
  grid.appendChild(sideCol);
  return grid;
}

function pageHead(): HTMLElement {
  const head = el('div', 'crm-head');
  const left = el('div');
  left.appendChild(el('h1', 'crm-head__title', 'داشبورد فروش'));
  left.appendChild(el('p', 'crm-head__sub', 'نمای کلی تیم فروش · دورهٔ جاری · آخرین به‌روزرسانی ۵ دقیقه پیش'));

  const right = el('div', 'crm-head__actions');
  [
    new devinuxButton({ label: 'سرنخ جدید', icon: 'user-plus', variant: 'primary', size: 'sm', onClick: () => openNewLead() }),
    new devinuxButton({ label: 'بروزرسانی', icon: 'rotate', variant: 'outline', size: 'sm', onClick: () => toast('داده‌ها بروزرسانی شد') }),
    new devinuxButton({ label: 'خروجی گزارش', icon: 'file-export', variant: 'ghost', size: 'sm', onClick: () => toast('خروجی گزارش در حال آماده‌سازی است') })
  ].forEach(button => right.appendChild(button.render().get(0)!));

  head.appendChild(left);
  head.appendChild(right);
  return head;
}

function footer(): HTMLElement {
  const foot = el('footer', 'crm-footer');
  const inner = el('div', 'crm-footer__inner');
  inner.appendChild(el('span', '', '© ۲۰۲۶ DemiCRM · دموی داشبورد ساخته‌شده با Devinux UI Toolkit'));
  const links = el('ul', 'crm-footer__links');
  [['خانه', 'index.html'], ['کامپوننت‌ها', 'demo.html'], ['مستندات', 'docs.html'], ['شروع', 'start.html']].forEach(([label, href]) => {
    const li = el('li');
    const a = el('a');
    a.href = href;
    a.textContent = label;
    li.appendChild(a);
    links.appendChild(li);
  });
  inner.appendChild(links);
  foot.appendChild(inner);
  return foot;
}

function body(): HTMLElement {
  const wrap = el('div', 'crm-body');
  wrap.appendChild(sidebar());

  const main = el('main', 'crm-main');
  main.appendChild(pageHead());
  main.appendChild(filtersPanel());
  main.appendChild(kpiRow());
  main.appendChild(cols());

  wrap.appendChild(main);
  return wrap;
}

function kpiRow(): HTMLElement {
  const row = el('div', 'crm-kpis');
  KPIS.forEach(kpi => row.appendChild(kpiCard(kpi)));
  return row;
}

function init(): void {
  const root = document.getElementById('crmApp');
  if (!root) return;
  root.innerHTML = '';
  root.appendChild(topbar());
  root.appendChild(body());
  root.appendChild(footer());
}

init();
