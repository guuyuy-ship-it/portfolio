// Serves the static site. Adds HTTP Range support for /media/* so that
// Safari / iPhone can play the videos (it requires 206 partial responses).
export default {
  async fetch(request, env) {
    const plain = new Request(request.url, { method: request.method, headers: { "Accept-Encoding": "identity" } });
    const res = await env.ASSETS.fetch(plain);
    const range = request.headers.get("Range");
    if (!range || res.status !== 200 || !res.body) {
      if (res.status === 200) {
        const h = new Headers(res.headers);
        h.set("Accept-Ranges", "bytes");
        return new Response(res.body, { status: 200, headers: h });
      }
      return res;
    }
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m) return res;
    let size = Number(res.headers.get("Content-Length"));
    if (!size) {
      // No length header (e.g. compressed/chunked): buffer once and slice.
      const buf = await res.arrayBuffer();
      size = buf.byteLength;
      let s, e;
      if (m[1] === "") { s = Math.max(0, size - Number(m[2])); e = size - 1; }
      else { s = Number(m[1]); e = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
      if (s >= size || s > e) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      const h0 = new Headers(res.headers);
      h0.delete("Content-Encoding");
      h0.set("Content-Range", `bytes ${s}-${e}/${size}`);
      h0.set("Content-Length", String(e - s + 1));
      h0.set("Accept-Ranges", "bytes");
      return new Response(buf.slice(s, e + 1), { status: 206, headers: h0 });
    }
    let start, end;
    if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start >= size || start > end) {
      res.body.cancel();
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const len = end - start + 1;
    const reader = res.body.getReader();
    let pos = 0, sent = 0;
    const body = new ReadableStream({
      async pull(ctrl) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) { ctrl.close(); return; }
          const cStart = pos, cEnd = pos + value.byteLength;
          pos = cEnd;
          if (cEnd <= start) continue;
          const from = Math.max(0, start - cStart);
          const to = Math.min(value.byteLength, from + (len - sent));
          const part = value.subarray(from, to);
          sent += part.byteLength;
          ctrl.enqueue(part);
          if (sent >= len) { reader.cancel(); ctrl.close(); }
          return;
        }
      },
      cancel() { reader.cancel(); }
    });
    const h = new Headers(res.headers);
    h.set("Content-Range", `bytes ${start}-${end}/${size}`);
    h.set("Content-Length", String(len));
    h.set("Accept-Ranges", "bytes");
    return new Response(body, { status: 206, headers: h });
  }
};
