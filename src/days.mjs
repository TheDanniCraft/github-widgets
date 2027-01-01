// The seven UTC days up to and including endDay, oldest first.
export function weekDays(endDay) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${endDay}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 6 + index);
    return date.toISOString().slice(0, 10);
  });
}
