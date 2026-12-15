export interface CategoryColorTheme {
  cardSurface: string;
  cardHoverBorder: string;
  iconSolid: string;
  iconSoft: string;
  titleHover: string;
  accentText: string;
  buttonBg: string;
  navActive: string;
  navHover: string;
  mobileTile: string;
  headerBanner: string;
}

const THEMES: Record<string, CategoryColorTheme> = {
  rose: {
    cardSurface: 'bg-gradient-to-br from-rose-50/85 via-white to-pink-50/35 border-rose-200/80',
    cardHoverBorder: 'hover:border-rose-400 hover:shadow-rose-100/80',
    iconSolid: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm shadow-rose-200',
    iconSoft: 'bg-rose-100 text-rose-700',
    titleHover: 'group-hover:text-rose-700',
    accentText: 'text-rose-700',
    buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white',
    navActive: 'text-rose-700 border-rose-600',
    navHover: 'hover:text-rose-700 hover:border-rose-300',
    mobileTile: 'bg-rose-50/80 border-rose-200 text-rose-900 hover:bg-rose-100',
    headerBanner: 'bg-gradient-to-r from-rose-50 via-pink-50/60 to-white border-rose-200',
  },
  indigo: {
    cardSurface: 'bg-gradient-to-br from-indigo-50/85 via-white to-violet-50/35 border-indigo-200/80',
    cardHoverBorder: 'hover:border-indigo-400 hover:shadow-indigo-100/80',
    iconSolid: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200',
    iconSoft: 'bg-indigo-100 text-indigo-700',
    titleHover: 'group-hover:text-indigo-700',
    accentText: 'text-indigo-700',
    buttonBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    navActive: 'text-indigo-700 border-indigo-600',
    navHover: 'hover:text-indigo-700 hover:border-indigo-300',
    mobileTile: 'bg-indigo-50/80 border-indigo-200 text-indigo-900 hover:bg-indigo-100',
    headerBanner: 'bg-gradient-to-r from-indigo-50 via-violet-50/60 to-white border-indigo-200',
  },
  emerald: {
    cardSurface: 'bg-gradient-to-br from-emerald-50/85 via-white to-teal-50/35 border-emerald-200/80',
    cardHoverBorder: 'hover:border-emerald-400 hover:shadow-emerald-100/80',
    iconSolid: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-sm shadow-emerald-200',
    iconSoft: 'bg-emerald-100 text-emerald-700',
    titleHover: 'group-hover:text-emerald-700',
    accentText: 'text-emerald-700',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    navActive: 'text-emerald-700 border-emerald-600',
    navHover: 'hover:text-emerald-700 hover:border-emerald-300',
    mobileTile: 'bg-emerald-50/80 border-emerald-200 text-emerald-900 hover:bg-emerald-100',
    headerBanner: 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border-emerald-200',
  },
  blue: {
    cardSurface: 'bg-gradient-to-br from-blue-50/85 via-white to-sky-50/35 border-blue-200/80',
    cardHoverBorder: 'hover:border-blue-400 hover:shadow-blue-100/80',
    iconSolid: 'bg-gradient-to-br from-blue-600 to-sky-600 text-white shadow-sm shadow-blue-200',
    iconSoft: 'bg-blue-100 text-blue-700',
    titleHover: 'group-hover:text-blue-700',
    accentText: 'text-blue-700',
    buttonBg: 'bg-blue-600 hover:bg-blue-700 text-white',
    navActive: 'text-blue-700 border-blue-600',
    navHover: 'hover:text-blue-700 hover:border-blue-300',
    mobileTile: 'bg-blue-50/80 border-blue-200 text-blue-900 hover:bg-blue-100',
    headerBanner: 'bg-gradient-to-r from-blue-50 via-sky-50/60 to-white border-blue-200',
  },
  amber: {
    cardSurface: 'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/40 border-amber-200/85',
    cardHoverBorder: 'hover:border-amber-400 hover:shadow-amber-100/80',
    iconSolid: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-200',
    iconSoft: 'bg-amber-100 text-amber-800',
    titleHover: 'group-hover:text-amber-700',
    accentText: 'text-amber-700',
    buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white',
    navActive: 'text-amber-700 border-amber-600',
    navHover: 'hover:text-amber-700 hover:border-amber-300',
    mobileTile: 'bg-amber-50/80 border-amber-200 text-amber-950 hover:bg-amber-100',
    headerBanner: 'bg-gradient-to-r from-amber-50 via-orange-50/60 to-white border-amber-200',
  },
  violet: {
    cardSurface: 'bg-gradient-to-br from-violet-50/85 via-white to-fuchsia-50/35 border-violet-200/80',
    cardHoverBorder: 'hover:border-violet-400 hover:shadow-violet-100/80',
    iconSolid: 'bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-sm shadow-violet-200',
    iconSoft: 'bg-violet-100 text-violet-700',
    titleHover: 'group-hover:text-violet-700',
    accentText: 'text-violet-700',
    buttonBg: 'bg-violet-600 hover:bg-violet-700 text-white',
    navActive: 'text-violet-700 border-violet-600',
    navHover: 'hover:text-violet-700 hover:border-violet-300',
    mobileTile: 'bg-violet-50/80 border-violet-200 text-violet-900 hover:bg-violet-100',
    headerBanner: 'bg-gradient-to-r from-violet-50 via-fuchsia-50/60 to-white border-violet-200',
  },
  cyan: {
    cardSurface: 'bg-gradient-to-br from-cyan-50/85 via-white to-sky-50/35 border-cyan-200/80',
    cardHoverBorder: 'hover:border-cyan-400 hover:shadow-cyan-100/80',
    iconSolid: 'bg-gradient-to-br from-cyan-600 to-blue-600 text-white shadow-sm shadow-cyan-200',
    iconSoft: 'bg-cyan-100 text-cyan-800',
    titleHover: 'group-hover:text-cyan-700',
    accentText: 'text-cyan-700',
    buttonBg: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    navActive: 'text-cyan-700 border-cyan-600',
    navHover: 'hover:text-cyan-700 hover:border-cyan-300',
    mobileTile: 'bg-cyan-50/80 border-cyan-200 text-cyan-950 hover:bg-cyan-100',
    headerBanner: 'bg-gradient-to-r from-cyan-50 via-sky-50/60 to-white border-cyan-200',
  },
  red: {
    cardSurface: 'bg-gradient-to-br from-red-50/85 via-white to-orange-50/35 border-red-200/80',
    cardHoverBorder: 'hover:border-red-400 hover:shadow-red-100/80',
    iconSolid: 'bg-gradient-to-br from-red-600 to-rose-600 text-white shadow-sm shadow-red-200',
    iconSoft: 'bg-red-100 text-red-700',
    titleHover: 'group-hover:text-red-700',
    accentText: 'text-red-700',
    buttonBg: 'bg-red-600 hover:bg-red-700 text-white',
    navActive: 'text-red-700 border-red-600',
    navHover: 'hover:text-red-700 hover:border-red-300',
    mobileTile: 'bg-red-50/80 border-red-200 text-red-900 hover:bg-red-100',
    headerBanner: 'bg-gradient-to-r from-red-50 via-rose-50/60 to-white border-red-200',
  },
  teal: {
    cardSurface: 'bg-gradient-to-br from-teal-50/85 via-white to-emerald-50/35 border-teal-200/80',
    cardHoverBorder: 'hover:border-teal-400 hover:shadow-teal-100/80',
    iconSolid: 'bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-sm shadow-teal-200',
    iconSoft: 'bg-teal-100 text-teal-800',
    titleHover: 'group-hover:text-teal-700',
    accentText: 'text-teal-700',
    buttonBg: 'bg-teal-600 hover:bg-teal-700 text-white',
    navActive: 'text-teal-700 border-teal-600',
    navHover: 'hover:text-teal-700 hover:border-teal-300',
    mobileTile: 'bg-teal-50/80 border-teal-200 text-teal-950 hover:bg-teal-100',
    headerBanner: 'bg-gradient-to-r from-teal-50 via-emerald-50/60 to-white border-teal-200',
  },
  sky: {
    cardSurface: 'bg-gradient-to-br from-sky-50/85 via-white to-blue-50/35 border-sky-200/80',
    cardHoverBorder: 'hover:border-sky-400 hover:shadow-sky-100/80',
    iconSolid: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-200',
    iconSoft: 'bg-sky-100 text-sky-800',
    titleHover: 'group-hover:text-sky-700',
    accentText: 'text-sky-700',
    buttonBg: 'bg-sky-600 hover:bg-sky-700 text-white',
    navActive: 'text-sky-700 border-sky-600',
    navHover: 'hover:text-sky-700 hover:border-sky-300',
    mobileTile: 'bg-sky-50/80 border-sky-200 text-sky-950 hover:bg-sky-100',
    headerBanner: 'bg-gradient-to-r from-sky-50 via-blue-50/60 to-white border-sky-200',
  },
};

const SLUG_TO_ACCENT: Record<string, string> = {
  'pdf-tools': 'rose',
  'ai-tools': 'indigo',
  calculators: 'emerald',
  'resume-builder': 'blue',
  'govt-schemes': 'amber',
  'image-tools': 'violet',
  'jobs-career': 'cyan',
  'youtube-tools': 'red',
  education: 'teal',
  'travel-planner': 'sky',
};

export function getCategoryColorTheme(accentOrSlug?: string): CategoryColorTheme {
  if (!accentOrSlug) return THEMES.blue;
  if (THEMES[accentOrSlug]) return THEMES[accentOrSlug];
  const mapped = SLUG_TO_ACCENT[accentOrSlug];
  return THEMES[mapped || 'blue'] || THEMES.blue;
}
