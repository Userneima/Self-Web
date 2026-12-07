import type { ReactNode } from "react";
import { useLang, type T } from "@/lib/lang";

type NodeCard = {
  eyebrow: T;
  title: T;
  body: T;
};

const baseLayer: NodeCard[] = [
  {
    eyebrow: { zh: "跨设备同步", en: "Synced across machines" },
    title: { zh: "记忆与进度", en: "Memory & checkpoints" },
    body: {
      zh: "个人档案、项目清单、任务状态与上一段对话记录，开新会话自动载入",
      en: "Profile, project index, task state, and recent session tails loaded on start",
    },
  },
  {
    eyebrow: { zh: "按需加载", en: "Loaded on demand" },
    title: { zh: "规则与分层技能", en: "Rules & layered skills" },
    body: {
      zh: "一份正本同步各家 agent；按文件类型注入规则，技能分常驻、项目与手动三档",
      en: "One source synced across agents; rules load by file type and skills split into three tiers",
    },
  },
];

const executionLayer: NodeCard[] = [
  {
    eyebrow: { zh: "按判断需求分档", en: "Routed by judgment" },
    title: { zh: "多模型分工与交叉审查", en: "Multi-model & cross-review" },
    body: {
      zh: "主力模型负责方案、核心代码与验收；轻量模型接机械活；交付前换另一家模型独立审查",
      en: "Primary model designs, codes, and accepts; fast model takes batch work; another vendor reviews before shipping",
    },
  },
  {
    eyebrow: { zh: "程序强制拦截", en: "Enforced in code" },
    title: { zh: "生命周期 Hooks", en: "Lifecycle hooks" },
    body: {
      zh: "靠脚本在固定时机把关：防多对话误提交、查运行中任务、核实检查与界面对比图证据",
      en: "Scripts guard fixed lifecycle points: git scope, active tasks, test evidence, and before/after UI checks",
    },
  },
];

export default function AgentSystemDiagram({ className = "mt-6" }: { className?: string }) {
  const { t } = useLang();

  return (
    <figure aria-labelledby="agent-system" className={`rounded-2xl border border-[#e7dac5] bg-[#f8f1e4] p-3.5 sm:p-6 ${className}`}>
      <figcaption id="agent-system" className="scroll-mt-20 font-serif-zh text-[19px] font-medium leading-snug text-[#2c2319] sm:text-[22px]">
        {t({ zh: "这套个人 AI 系统怎么运转", en: "How this personal AI system runs" })}
      </figcaption>
      <div className="mt-5">
        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
          {baseLayer.map((node) => (
            <div key={node.title.en} className="rounded-xl border border-[#e4d4bc] bg-[#fffdf8] px-3.5 py-3 sm:px-4">
              <p className="font-mono-ui text-[10.5px] uppercase tracking-[0.08em] text-[#8d7d67]">{t(node.eyebrow)}</p>
              <p className="mt-1 text-[14.5px] font-semibold text-[#382b1f] sm:text-[15px]">{t(node.title)}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#695846] sm:text-[13px]">{t(node.body)}</p>
            </div>
          ))}
        </div>

        <Connector>{t({ zh: "进入日常干活", en: "Into daily execution" })}</Connector>

        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
          {executionLayer.map((node) => (
            <div key={node.title.en} className="rounded-xl border border-[#e4d4bc] bg-[#fffdf8] px-3.5 py-3 sm:px-4">
              <p className="font-mono-ui text-[10.5px] uppercase tracking-[0.08em] text-[#8d7d67]">{t(node.eyebrow)}</p>
              <p className="mt-1 text-[14.5px] font-semibold text-[#382b1f] sm:text-[15px]">{t(node.title)}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#695846] sm:text-[13px]">{t(node.body)}</p>
            </div>
          ))}
        </div>

        <Connector>{t({ zh: "沉淀真实纠偏", en: "Log real corrections" })}</Connector>

        <div className="rounded-xl border border-[#caa16d] bg-[#f1dfbf] px-3.5 py-3.5 text-center sm:px-5 sm:py-4">
          <p className="text-[14.5px] font-semibold text-[#382b1f] sm:text-[15.5px]">
            {t({ zh: "真实长对话评测 · 规则只减不增", en: "Long-context evals · Strict rule budget" })}
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-[#59452f] sm:text-[13px]">
            {t({
              zh: "从日常纠正记录还原事故做对照评测，定期体检技能使用率与护栏误报率；没用的删掉，反复犯的升成程序拦截。",
              en: "Rebuild real failures for A/B evals and audit skill usage and hook noise regularly: drop what does not help, turn recurring misses into code.",
            })}
          </p>
        </div>
      </div>
    </figure>
  );
}

function Connector({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid min-h-12 place-content-center px-1 py-2.5 text-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-[#b99970]">
      <span className="relative bg-[#f8f1e4] px-1.5 text-[11px] leading-snug text-[#6d4d2d] sm:px-2 sm:text-[12px]">{children}</span>
      <span aria-hidden className="absolute bottom-0 left-1/2 size-[5px] -translate-x-[2px] -translate-y-px rotate-45 border-b border-r border-[#9b7449]" />
    </div>
  );
}
