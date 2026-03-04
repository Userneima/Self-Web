"use client";

import { motion } from "framer-motion";
import { useLanguage } from "../context/LanguageContext";
import { enMessages, zhMessages } from "../../i18n";

export default function Hero() {
  const { locale } = useLanguage();
  const messages = locale === 'zh-CN' ? zhMessages : enMessages;

  return (
    <section className="relative min-h-screen flex items-center justify-center px-6 py-20 overflow-hidden">
      {/* 背景渐变效果 */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-surface/50 to-background pointer-events-none" />
      
      {/* 光晕效果 */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        {/* 名字 */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <h1 className="text-6xl md:text-8xl font-bold tracking-tight mb-6 bg-gradient-to-r from-white via-white to-white/70 bg-clip-text text-transparent">
            {messages.hero_name}
          </h1>
        </motion.div>

        {/* 身份标签 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="flex flex-wrap justify-center gap-3 mb-8"
        >
          <span className="px-4 py-2 text-sm md:text-base text-secondary bg-surface border border-border rounded-full">
            {messages.hero_title1}
          </span>
          <span className="px-4 py-2 text-sm md:text-base text-secondary bg-surface border border-border rounded-full">
            {messages.hero_title2}
          </span>
          <span className="px-4 py-2 text-sm md:text-base text-secondary bg-surface border border-border rounded-full">
            {messages.hero_title3}
          </span>
        </motion.div>

        {/* Slogan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
          className="mb-12"
        >
          <p className="text-xl md:text-2xl text-muted max-w-3xl mx-auto leading-relaxed">
            {messages.hero_slogan}
          </p>
        </motion.div>

        {/* CTA 按钮 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
        >
          <a
            href="#projects"
            className="inline-flex items-center gap-2 px-8 py-4 text-sm font-medium text-background bg-white rounded-full hover:bg-white/90 transition-all duration-300 hover:scale-105"
          >
            {messages.hero_cta}
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </a>
        </motion.div>
      </div>

      {/* 向下滚动提示 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="w-6 h-10 border-2 border-border rounded-full flex justify-center pt-2"
        >
          <div className="w-1 h-2 bg-muted rounded-full" />
        </motion.div>
      </motion.div>
    </section>
  );
}
