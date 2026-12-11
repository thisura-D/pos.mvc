export type Page<T> = {
  content: T[];
  number: number; // 0-based, like Spring Data
  size: number;
  totalElements: number;
  totalPages: number;
};

export function pageOf<T>(content: T[], number: number, size: number, totalElements: number): Page<T> {
  return { content, number, size, totalElements, totalPages: Math.ceil(totalElements / size) };
}

/** "?page=abc" or "?page=-3" -> 0 */
export function pageNumber(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n >= 0 && n < 100000 ? n : 0;
}
