// Keep public reads bounded, including decoding the response body.
export async function withReadTimeout(read, signal, timeoutMs = 20000) {
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), timeoutMs);
  const combined = signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal;
  try {
    return await read(combined);
  } catch (error) {
    if (deadline.signal.aborted && !signal?.aborted) {
      throw new Error("Dữ liệu phản hồi quá lâu. Vui lòng thử lại.", { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
