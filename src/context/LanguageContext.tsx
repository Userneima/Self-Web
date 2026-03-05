'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Locale, supportedLocales } from '../../i18n';

// 定义上下文类型
interface LanguageContextType {
  locale: Locale;
  changeLanguage: (locale: Locale) => void;
}

// 创建上下文
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// 上下文提供者组件
interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  // 初始渲染使用固定默认值，确保服务端和客户端一致，避免 hydration mismatch
  const [locale, setLocale] = useState<Locale>('en');
  const [isHydrated, setIsHydrated] = useState(false);

  // 客户端 hydration 完成后，从 localStorage 读取用户偏好语言
  useEffect(() => {
    const savedLocale = localStorage.getItem('language') as Locale;
    if (savedLocale && supportedLocales.includes(savedLocale)) {
      setLocale(savedLocale);
    }
    setIsHydrated(true);
  }, []);

  // 当语言变化时，保存到 localStorage（仅在 hydration 完成后）
  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem('language', locale);
    }
  }, [locale, isHydrated]);

  // 切换语言的函数
  const changeLanguage = (newLocale: Locale) => {
    if (supportedLocales.includes(newLocale)) {
      setLocale(newLocale);
    }
  };

  return (
    <LanguageContext.Provider value={{ locale, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

// 自定义钩子，方便在组件中使用上下文
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
