export function bulletinDateCode(date: string) {
  return date.slice(2).replaceAll("-", "");
}

export function bulletinTitle(date: string) {
  const week = ["첫째", "둘째", "셋째", "넷째", "다섯째"][Math.floor((Number(date.slice(-2)) - 1) / 7)];
  return `${Number(date.slice(5, 7))}월 ${week}주 주보`;
}

export const bulletinHref = (date: string) => `/bulletins?date=${encodeURIComponent(date)}`;

/** 카드가 제목을 따옴표로 감싸므로, 제목 전체를 감싼 따옴표만 벗긴다. 제목 안의 따옴표는 그대로 둔다. */
export const unquoted = (title: string) => title.trim().replace(/^(?:["“”]([^"“”]*)["“”]|['‘’]([^'‘’]*)['‘’])$/, "$1$2").trim();
