import type { WalineComment } from "@waline/api";

export function submissionStatus(comment: WalineComment) {
  return comment.status === "waiting" || comment.status === "spam" ? "waiting" : "approved";
}

export const waitingMessage = { zh: "已收到，审核通过后显示", en: "Received. Visible after review." };
