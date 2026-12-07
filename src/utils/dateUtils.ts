export const parseDateAny = (d: string | null | undefined): Date => {
  if (!d) return new Date();
  const t = new Date(d).getTime();
  if (isNaN(t)) {
    const parts = d.split(' ');
    const datePart = parts[0];
    const timePart = parts[1] || '00:00:00';
    const dp = datePart.split('/');
    if (dp.length === 3) {
      return new Date(`${dp[2]}-${dp[1]}-${dp[0]}T${timePart}`);
    }
  }
  return new Date(d);
};
