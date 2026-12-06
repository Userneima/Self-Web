"use client";

// Sends visitors back to the stall; used by pages that are switched off.
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function GoHome() {
  const router = useRouter();
  useEffect(() => router.replace("/"), [router]);
  return null;
}
