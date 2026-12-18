import { createHash, createHmac } from "node:crypto";

export class StorageError extends Error {}
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const hmac = (key: string | Buffer, value: string) =>
  createHmac("sha256", key).update(value).digest();
const encode = (value: string) =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase(),
  );

export function storageConfigured() {
  return [
    "R2_ACCOUNT_ID",
    "R2_BUCKET_NAME",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
  ].every((k) => !!process.env[k]);
}

// S3 Signature Version 4, with a short-lived URL for one private object.
export function signedObjectUrl(
  method: "GET" | "PUT" | "DELETE",
  key: string,
  expires = 60,
) {
  const account = process.env.R2_ACCOUNT_ID;
  const bucket = process.env.R2_BUCKET_NAME;
  const access = process.env.R2_ACCESS_KEY_ID;
  const secret = process.env.R2_SECRET_ACCESS_KEY;
  if (
    !account ||
    !bucket ||
    !access ||
    !secret ||
    !/^[a-f0-9]{32}$/i.test(account) ||
    !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)
  )
    throw new StorageError("Private photo storage is not configured.");
  const host = account + ".r2.cloudflarestorage.com";
  const path =
    "/" + encode(bucket) + "/" + key.split("/").map(encode).join("/");
  const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = timestamp.slice(0, 8);
  const scope = day + "/auto/s3/aws4_request";
  const params: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Content-Sha256": "UNSIGNED-PAYLOAD",
    "X-Amz-Credential": access + "/" + scope,
    "X-Amz-Date": timestamp,
    "X-Amz-Expires": String(expires),
    "X-Amz-SignedHeaders": "host",
  };
  const query = Object.keys(params)
    .sort()
    .map((k) => encode(k) + "=" + encode(params[k]))
    .join("&");
  const canonical = [
    method,
    path,
    query,
    "host:" + host + "\n",
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const signing = hmac(
    hmac(hmac(hmac("AWS4" + secret, day), "auto"), "s3"),
    "aws4_request",
  );
  const signature = createHmac("sha256", signing)
    .update(["AWS4-HMAC-SHA256", timestamp, scope, hash(canonical)].join("\n"))
    .digest("hex");
  return (
    "https://" + host + path + "?" + query + "&X-Amz-Signature=" + signature
  );
}

export async function readObject(key: string, limit: number) {
  const response = await fetch(signedObjectUrl("GET", key), {
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok || !response.body)
    throw new StorageError("Unable to read the uploaded photo.");
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new StorageError("Photo exceeds the allowed size.");
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
}
export async function writeObject(
  key: string,
  bytes: Buffer,
  contentType: string,
) {
  const response = await fetch(signedObjectUrl("PUT", key), {
    method: "PUT",
    body: new Uint8Array(bytes),
    headers: { "Content-Type": contentType },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new StorageError("Unable to save the photo.");
}
export async function deleteObject(key: string) {
  const response = await fetch(signedObjectUrl("DELETE", key), {
    method: "DELETE",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new StorageError("Unable to remove the temporary photo.");
}
