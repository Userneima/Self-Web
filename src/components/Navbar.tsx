"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLanguage } from "../context/LanguageContext";
import { enMessages, zhMessages } from "../../i18n";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { locale, changeLanguage } = useLanguage();

  // 获取当前语言的消息
  const messages = locale === 'zh-CN' ? zhMessages : enMessages;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6 }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-background/80 backdrop-blur-xl border-b border-border"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <a href="#" className="flex items-center">
              <img src={`${process.env.__NEXT_ROUTER_BASEPATH || ''}/logo-black.png`} alt="Logo" className="w-10 h-10 rounded-lg" />
            </a>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <a
                href="#projects"
                className="text-sm text-secondary hover:text-primary transition-colors"
              >
                {messages.nav_projects}
              </a>
              <a
                href="#about"
                className="text-sm text-secondary hover:text-primary transition-colors"
              >
                {messages.nav_about}
              </a>
              <a
                href="#contact"
                className="text-sm text-secondary hover:text-primary transition-colors"
              >
                {messages.nav_contact}
              </a>
              {/* Language Switcher */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => changeLanguage('en')}
                  className={`text-sm transition-colors ${
                    locale === 'en' ? 'text-primary font-medium' : 'text-secondary hover:text-primary'
                  }`}
                >
                  {messages.language_en}
                </button>
                <span className="text-muted">/</span>
                <button
                  onClick={() => changeLanguage('zh-CN')}
                  className={`text-sm transition-colors ${
                    locale === 'zh-CN' ? 'text-primary font-medium' : 'text-secondary hover:text-primary'
                  }`}
                >
                  {messages.language_zh}
                </button>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center gap-4">
              {/* Mobile Language Switcher */}
              <button
                onClick={() => changeLanguage(locale === 'en' ? 'zh-CN' : 'en')}
                className="text-sm text-secondary hover:text-primary"
              >
                {locale === 'en' ? '中文' : 'EN'}
              </button>
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-secondary hover:text-primary"
                aria-label="Toggle menu"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isMobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-16 left-0 right-0 z-40 bg-background border-b border-border md:hidden"
        >
          <div className="px-6 py-4 flex flex-col gap-4">
            <a
              href="#projects"
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-sm text-secondary hover:text-primary transition-colors py-2"
            >
              {messages.nav_projects}
            </a>
            <a
              href="#about"
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-sm text-secondary hover:text-primary transition-colors py-2"
            >
              {messages.nav_about}
            </a>
            <a
              href="#contact"
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-sm text-secondary hover:text-primary transition-colors py-2"
            >
              {messages.nav_contact}
            </a>
          </div>
        </motion.div>
      )}
    </>
  );
}
