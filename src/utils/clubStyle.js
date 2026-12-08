// 분야별 색·아이콘. 카드와 상세 페이지 윗부분(배너)에 같이 씁니다.
export const CATEGORY_STYLE = {
  학술: { emoji: '📚', banner: 'from-sky-500 to-indigo-500', soft: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300' },
  운동: { emoji: '🏃', banner: 'from-emerald-500 to-teal-500', soft: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
  문화예술: { emoji: '🎨', banner: 'from-violet-500 to-fuchsia-500', soft: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300' },
  봉사: { emoji: '🤝', banner: 'from-amber-500 to-orange-500', soft: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  취미: { emoji: '🎲', banner: 'from-pink-500 to-rose-500', soft: 'bg-pink-50 text-pink-700 dark:bg-pink-500/10 dark:text-pink-300' },
}

const DEFAULT = { emoji: '✨', banner: 'from-slate-500 to-slate-700', soft: 'bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-slate-300' }

export function styleOf(club) {
  const base = CATEGORY_STYLE[club?.category] || DEFAULT
  return { ...base, emoji: club?.emoji || base.emoji }
}
