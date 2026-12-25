// Fotoğrafı bu cihazda tanır. Ayrı iş parçacığında çalışır, sayfa donmaz; ağa fotoğraf göndermez.
importScripts('vendor/ort.wasm.min.js', 'goals.js');
const base = new URL('.', self.location.href).href, STORE = 'yilim-model-1';
ort.env.wasm.wasmPaths = base + 'vendor/'; ort.env.wasm.numThreads = 1;
let ready;
async function file(path, onBytes) {
  const url = base + path, store = await caches.open(STORE).catch(() => null), old = await store?.match(url);
  if (old) return old.arrayBuffer();
  const r = await fetch(url); if (!r.ok) throw Error('indirilemedi');
  const parts = [], rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); onBytes(value.length); }
  const blob = new Blob(parts); await store?.put(url, new Response(blob)).catch(() => {}); return blob.arrayBuffer();
}
const load = () => ready ??= (async () => {
  let got = 0; const tick = n => postMessage({ bytes: got += n });
  const [model, bin, keys] = await Promise.all([file('model/tinyclip-40m-int8.onnx', tick), file('model/goals.bin', tick), file('model/goals.json', tick)]);
  return { net: await ort.InferenceSession.create(model, { executionProviders: ['wasm'] }), texts: new Float32Array(bin), keys: JSON.parse(new TextDecoder().decode(keys)) };
})().catch(e => { ready = null; throw e; });

// Modelin beklediği girdi: kısa kenar 224, ortadan kare kesit, CLIP normalizasyonu.
function pixels(bm) {
  const N = 224; let src = bm, w = bm.width, h = bm.height;
  while (Math.min(w, h) >= N * 2) { const c = new OffscreenCanvas(w >> 1, h >> 1); c.getContext('2d').drawImage(src, 0, 0, w >> 1, h >> 1); src = c; w >>= 1; h >>= 1; }
  const k = N / Math.min(w, h), c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  g.drawImage(src, (N - w * k) / 2, (N - h * k) / 2, w * k, h * k);
  const p = g.getImageData(0, 0, N, N).data, M = [.48145466, .4578275, .40821073], S = [.26862954, .26130258, .27577711], x = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) for (let ch = 0; ch < 3; ch++) x[ch * N * N + i] = (p[i * 4 + ch] / 255 - M[ch]) / S[ch];
  return new ort.Tensor('float32', x, [1, 3, N, N]);
}
onmessage = async ({ data: { id, blob } }) => {
  try {
    const { net, texts, keys } = await load(), bm = await createImageBitmap(blob);
    const out = await net.run({ pixel_values: pixels(bm) }); bm.close();
    postMessage({ id, p: yilimGoals.score(out.image_embeds.data, texts, keys) });
  } catch (e) { postMessage({ id, error: String(e?.message || e) }); }
};
