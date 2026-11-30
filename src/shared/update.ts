export const UPDATE_BUCKETS = 100;
export const UPDATE_BUCKET_HEADER = "x-deatch-bucket";

export function bucketOf(text: string | null): number | null {
  const bucket = Number(text);
  return text &&
    Number.isInteger(bucket) &&
    bucket >= 0 &&
    bucket < UPDATE_BUCKETS
    ? bucket
    : null;
}
