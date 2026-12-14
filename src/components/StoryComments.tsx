"use client";

import { submissionStatus, waitingMessage } from "@/lib/commentStatus";
import { useEffect, useRef, useState } from "react";
import { addComment, getComment, updateComment, type GetCommentResponse, type WalineComment } from "@waline/api";
import {
  DOODLE_H,
  DOODLE_W,
  DOODLE_WIDTHS,
  encodeGuestEntry,
  parseGuestEntry,
  strokeColorHex,
  strokeToSvgPath,
} from "@/lib/guestDoodle";
import { useLang } from "@/lib/lang";

const serverURL = process.env.NEXT_PUBLIC_COMMENT_SERVER ?? "https://comment.yuchao.tech";
const path = "/story";
const primary = "rounded-full bg-[#efc287] px-5 py-2 text-sm font-medium text-[#281a11] hover:bg-[#ffdaaa] disabled:opacity-60";
const input = "mt-2 w-full rounded-xl border border-white/15 bg-black/20 px-3 py-3 text-base text-[#fff6e8] placeholder:text-[#a49aae] focus:border-[#e7b97c] focus:outline-none";

// Waline returns rendered HTML. Extract text in an inert template, never mount visitor HTML.
export function messageText(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  template.content.querySelectorAll("p,br,li").forEach(node => node.after("\n"));
  return template.content.textContent?.trim() ?? "";
}

function Like({ item }: { item: WalineComment }) {
  const { lang, t } = useLang();
  const [count, setCount] = useState(item.like);
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function toggle() {
    setPending(true);
    setFailed(false);
    try {
      const result = await updateComment({ serverURL, lang, token: "", objectId: item.objectId, comment: { like: !liked } });
      if (result.errno) throw new Error();
      setCount(result.data.like);
      setLiked(!liked);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <button type="button" onClick={toggle} disabled={pending} aria-pressed={liked}
      aria-label={t({ zh: "点赞", en: "Like" })} className="px-2 py-1 text-sm text-[#e7b97c]">
      {failed ? t({ zh: "重试", en: "Retry" }) : (liked ? "♥ " : "♡ ") + count}
    </button>
  );
}

export default function StoryComments() {
  const { lang, t } = useLang();
  const section = useRef<HTMLElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [list, setList] = useState<GetCommentResponse>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<{ item: WalineComment; root: string | number }>();
  const [nick, setNick] = useState("");
  const [contact, setContact] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState<"approved" | "waiting">();

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setPage(1);
        observer.disconnect();
      }
    }, { rootMargin: "800px 0px" });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!page) return;
    const controller = new AbortController();
    const { signal } = controller;
    setLoadFailed(false);
    getComment({ serverURL, path, lang, page, pageSize: 20, sortBy: "insertedAt_desc", signal })
      .then(data => { if (!signal.aborted) setList(data); })
      .catch(() => { if (!signal.aborted) setLoadFailed(true); });
    return () => controller.abort();
  }, [lang, page, refresh]);

  function identify() {
    if (!message.trim() || sending || dialog.current?.open) return;
    setFailed(false);
    dialog.current?.showModal();
  }

  async function send() {
    if (sending || !nick.trim() || !message.trim()) return;
    setSending(true);
    setFailed(false);
    try {
      const result = await addComment({
        serverURL, lang,
        comment: {
          url: path, comment: encodeGuestEntry(message, []), nick: nick.trim(), ua: navigator.userAgent,
          // Waline strips mail from public responses. Never put contact details in link or comment.
          mail: contact.trim() || undefined,
          ...(reply && { pid: reply.item.objectId, rid: reply.root, at: reply.item.nick }),
        },
      });
      if (result.errno || !result.data?.objectId) throw new Error();
      dialog.current?.close();
      const status = submissionStatus(result.data);
      setSent(status);
      setContact("");
      setMessage("");
      if (!reply) setPage(1);
      setReply(undefined);
      setRefresh(value => value + 1);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <section ref={section} aria-labelledby="story-comments-title"
      className="story-comments print-hide mx-auto mt-20 max-w-[760px] rounded-3xl border border-white/10 bg-[#161122]/95 p-5 text-[#faf6ee] shadow-xl sm:p-8">
      <h2 id="story-comments-title" className="font-serif-zh text-[22px] font-semibold">
        {t({ zh: "留言", en: "Comments" })}
      </h2>
      <div className="mt-4 rounded-2xl border border-white/15 bg-white/[.035] p-4 focus-within:border-[#e7b97c]/70">
        {reply && <button type="button" className="mb-2 max-w-full break-all text-sm text-[#e7b97c]" onClick={() => setReply(undefined)}>
          {t({ zh: "回复", en: "Reply to" })} {reply.item.nick} ×
        </button>}
        <textarea ref={editor} aria-labelledby="story-comments-title" rows={3} maxLength={1000}
          placeholder={t({ zh: "想对我说点什么？", en: "What’s on your mind?" })}
          className="block w-full resize-y bg-transparent text-base leading-7 placeholder:text-[#b7adbf] focus:outline-none"
          value={message} onChange={e => { setMessage(e.target.value); setSent(undefined); }}
          onKeyDown={e => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              identify();
            }
          }} />
        <div className="mt-3 flex items-center justify-between">
          <span role="status" className="text-xs text-[#c2b7ca]">
            {sent === "waiting"
              ? t(waitingMessage)
              : sent ? t({ zh: "已发送", en: "Sent" }) : message.length + " / 1000"}
          </span>
          <button type="button" className={primary} disabled={!message.trim() || sending} onClick={identify}>
            {t({ zh: "发送", en: "Send" })}
          </button>
        </div>
      </div>

      <dialog ref={dialog} aria-labelledby="signature-title" onCancel={e => { if (sending) e.preventDefault(); }}
        className="m-auto max-h-[90dvh] w-[calc(100%-32px)] max-w-[540px] overflow-y-auto rounded-3xl border border-white/15 bg-[#20192d] p-6 text-[#faf6ee] shadow-2xl backdrop:bg-[#06040d]/75 backdrop:backdrop-blur-sm sm:p-8">
        <form onSubmit={e => { e.preventDefault(); void send(); }}>
          <h3 id="signature-title" className="font-serif-zh text-[22px] font-semibold">
            {t({ zh: "给留言署个名", en: "Sign your message" })}
          </h3>
          <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
            <label>{t({ zh: "你怎么称呼", en: "Your name" })} <span className="text-[#efc287]">*</span>
              <input className={input} required pattern=".*\S.*" maxLength={50} autoComplete="nickname"
                placeholder={t({ zh: "昵称就好", en: "Nickname" })} value={nick} disabled={sending} onChange={e => setNick(e.target.value)} />
            </label>
            <label>{t({ zh: "联系方式（选填）", en: "Contact (optional)" })}
              <input className={input} maxLength={150} autoComplete="off"
                placeholder={t({ zh: "微信号或邮箱", en: "WeChat ID or email" })} value={contact} disabled={sending} onChange={e => setContact(e.target.value)} />
            </label>
          </div>
          <p className="mt-4 text-[13px] leading-6 text-[#c8bdce]">
            {t({ zh: "署名和留言会公开，联系方式只有我能看到。", en: "Your name and message will be public. Only I can see your contact details." })}
          </p>
          {failed && <p role="alert" className="mt-3 text-sm text-[#ffb6a6]">{t({ zh: "发送失败，内容已保留，请稍后重试。", en: "Couldn’t send. Your draft is still here. Try again later." })}</p>}
          <div className="mt-6 flex justify-end gap-4">
            <button type="button" className="px-2 text-sm" disabled={sending} onClick={() => dialog.current?.close()}>
              {t({ zh: "取消", en: "Cancel" })}
            </button>
            <button type="submit" className={primary} disabled={sending || !nick.trim()}>
              {sending ? t({ zh: "发送中…", en: "Sending…" }) : t({ zh: "确认发送", en: "Confirm and send" })}
            </button>
          </div>
        </form>
      </dialog>

      {loadFailed && <button className="mt-5 text-sm text-[#efc287]" onClick={() => setRefresh(x => x + 1)}>
        {t({ zh: "留言加载失败，点击重试", en: "Couldn’t load comments. Retry" })}
      </button>}
      {list?.data.map(root => (
        <article key={root.objectId} className="mt-6 border-t border-white/10">
          {[root, ...root.children].map(item => (
            <div key={item.objectId} className={item === root ? "pt-5" : "ml-4 mt-4 border-l border-[#efc287]/30 pl-4"}>
              <div className="flex flex-wrap items-center gap-x-3 text-sm">
                <strong className="break-all text-[#efc287]">{item.nick}</strong>
                <time className="text-xs text-[#b7adbf]">{new Date(item.time).toLocaleDateString(lang === "zh" ? "zh-CN" : "en")}</time>
                <div className="ml-auto flex items-center">
                  <Like item={item} />
                  <button className="py-1 pl-2 text-[#dfd3c7]" onClick={() => {
                    setReply({ item, root: root.objectId });
                    setSent(undefined);
                    editor.current?.focus();
                  }}>{t({ zh: "回复", en: "Reply" })}</button>
                </div>
              </div>
              {(() => {
                const parsed = parseGuestEntry(messageText(item.comment));
                const mention = "reply_user" in item && item.reply_user && item.pid !== root.objectId ? "@" + item.reply_user.nick + " " : "";
                return (
                  <>
                    {(mention || parsed.text) && (
                      <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-7 text-[#e7dfe9]">
                        {mention}
                        {parsed.text}
                      </p>
                    )}
                    {parsed.strokes.length > 0 && (
                      <svg
                        viewBox={`0 0 ${DOODLE_W} ${DOODLE_H}`}
                        aria-label={t({ zh: "访客涂鸦", en: "Visitor doodle" })}
                        className="mt-2 w-full max-w-[280px] rounded-xl border border-white/10 bg-[#faf4e6] p-1.5"
                      >
                        {parsed.strokes.map((s, idx) => (
                          <path
                            key={idx}
                            d={strokeToSvgPath(s.pts)}
                            fill="none"
                            stroke={strokeColorHex(s.c)}
                            strokeWidth={DOODLE_WIDTHS[s.w] ?? DOODLE_WIDTHS[0]}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ))}
                      </svg>
                    )}
                  </>
                );
              })()}
            </div>
          ))}
        </article>
      ))}
      {list && list.totalPages > 1 && <div className="mt-6 flex justify-between text-sm text-[#efc287]">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>{t({ zh: "上一页", en: "Previous" })}</button>
        <span>{list.page} / {list.totalPages}</span>
        <button disabled={page >= list.totalPages} onClick={() => setPage(page + 1)}>{t({ zh: "下一页", en: "Next" })}</button>
      </div>}
    </section>
  );
}
