export function upcomingPublishDates(now = new Date()) {
  const korea = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const sunday = new Date(Date.UTC(korea.getUTCFullYear(), korea.getUTCMonth(), korea.getUTCDate()));
  sunday.setUTCDate(sunday.getUTCDate() + (7 - sunday.getUTCDay()) % 7);
  return Array.from({ length: 5 }, (_, index) => {
    const date = new Date(sunday);
    date.setUTCDate(date.getUTCDate() + (index - 1) * 7);
    return date.toISOString().slice(0, 10);
  });
}

// The bulletin covers last Sunday's sermon, so a new sermon date starts one week before the publish date.
export function sermonDateFor(publishDate: string) {
  const date = new Date(`${publishDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 7);
  return date.toISOString().slice(0, 10);
}
