export const borderColors = [
  { value: '', label: '기본', border: 'border-cloud-200 dark:border-white/10' },
  { value: 'red', label: '연한 빨강', border: 'border-red-300 dark:border-red-400/70' },
  { value: 'yellow', label: '연한 노랑', border: 'border-yellow-300 dark:border-yellow-400/70' },
  { value: 'sky', label: '연한 하늘색', border: 'border-sky-300 dark:border-sky-400/70' },
]

export function titleBorder(color) {
  return (borderColors.find(({ value }) => value === color) ?? borderColors[0]).border
}
