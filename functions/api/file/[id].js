// Import trực tiếp file mapping.json (đặt cùng thư mục với worker.js)
import mapping from './mapping.json' assert { type: "json" };

export async function onRequest(context) {
  const { params, env, request } = context;
  const filename = params.id; // ví dụ: audio_1190912.htm

  if (!filename) {
    return new Response("Missing file name", { status: 400 });
  }

  // Tra fileID từ mapping local
  const fileID = mapping[filename];
  if (!fileID) {
    return new Response("File not found in mapping.json", { status: 404 });
  }

  const apiKey = env.GOOGLE_API_KEY;
  const range = request.headers.get("range");

  // Fetch từ Google Drive
  const driveURL = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileID)}?alt=media&key=${apiKey}`;
  const resp = await fetch(driveURL, {
    headers: range ? { "Range": range } : {},
    cf: { cacheEverything: true, cacheTtl: 2592000 }
  });

  // Headers
  const headers = new Headers(resp.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set(
    "Access-Control-Expose-Headers",
    "Content-Length, Content-Range, Accept-Ranges, ETag"
  );
  headers.set("Content-Disposition", `inline; filename="${filename}"`);

  if (!headers.has("cache-control"))
    headers.set("cache-control", "public, max-age=86400");
  if (!headers.has("accept-ranges"))
    headers.set("accept-ranges", "bytes");

  return new Response(resp.body, { status: resp.status, headers });
}
