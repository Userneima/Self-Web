"use client";

import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

type CacheEntry =
  | { status: "pending"; promise: Promise<GLTF> }
  | { status: "fulfilled"; data: GLTF }
  | { status: "rejected"; error: unknown };

const cache = new Map<string, CacheEntry>();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((cb) => cb());
}

async function fetchModel(url: string): Promise<ArrayBuffer> {
  // Match <link rel="preload" as="fetch" crossOrigin="anonymous"> so the browser
  // reuses the preloaded response with zero duplicate network requests.
  const res = await fetch(url, { mode: "cors", credentials: "same-origin" });
  if (!res.ok) {
    throw new Error(`Failed to fetch GLTF ${url}: ${res.status}`);
  }
  return res.arrayBuffer();
}

async function loadModelBytes(url: string): Promise<ArrayBuffer> {
  if (!url.endsWith(".gz")) return fetchModel(url);
  const original = url.slice(0, -3);
  if (typeof DecompressionStream === "undefined") return fetchModel(original);
  try {
    const bytes = await fetchModel(url);
    // Some static hosts already apply Content-Encoding: gzip.
    if (new DataView(bytes).getUint32(0, true) === 0x46546c67) return bytes;
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(stream).arrayBuffer();
  } catch {
    return fetchModel(original);
  }
}

async function fetchAndParseGLTF(url: string): Promise<GLTF> {
  const buf = await loadModelBytes(url);
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  return await new Promise<GLTF>((resolve, reject) => {
    loader.parse(buf, "", resolve, reject);
  });
}

export function preloadGLTF(url: string): Promise<GLTF> {
  if (typeof window === "undefined") {
    return Promise.resolve({} as GLTF);
  }
  const existing = cache.get(url);
  if (existing) {
    if (existing.status === "pending") return existing.promise;
    if (existing.status === "fulfilled") return Promise.resolve(existing.data);
    return Promise.reject(existing.error);
  }
  const promise = fetchAndParseGLTF(url)
    .then((data) => {
      cache.set(url, { status: "fulfilled", data });
      notify();
      return data;
    })
    .catch((error) => {
      cache.set(url, { status: "rejected", error });
      notify();
      throw error;
    });
  cache.set(url, { status: "pending", promise });
  return promise;
}

export function useGLTFModel(url: string): GLTF {
  const entry = cache.get(url);
  if (!entry) {
    throw preloadGLTF(url);
  }
  if (entry.status === "pending") {
    throw entry.promise;
  }
  if (entry.status === "rejected") {
    throw entry.error;
  }
  return entry.data;
}

export function areModelsSettled(urls: string[]): boolean {
  return urls.every((url) => {
    const entry = cache.get(url);
    return entry !== undefined && entry.status !== "pending";
  });
}

export function onModelsSettled(urls: string[], cb: () => void): () => void {
  if (areModelsSettled(urls)) {
    cb();
    return () => {};
  }
  const check = () => {
    if (areModelsSettled(urls)) {
      listeners.delete(check);
      cb();
    }
  };
  listeners.add(check);
  return () => {
    listeners.delete(check);
  };
}
