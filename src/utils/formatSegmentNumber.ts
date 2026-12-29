export function formatSegmentNumber(index: number, total: number) {
  const number = String(index + 1).padStart(String(total).length, '0');
  return `${number}/${total}`;
}
