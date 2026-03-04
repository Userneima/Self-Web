"use client";

import Hero from "@/components/Hero";
import ProjectGallery from "@/components/ProjectGallery";
import AboutMe from "@/components/AboutMe";
import Contact from "@/components/Contact";
import Navbar from "@/components/Navbar";
import { LanguageProvider } from "@/context/LanguageContext";

export default function Home() {
  return (
    <LanguageProvider>
      <Navbar />
      <main className="relative">
        <Hero />
        <ProjectGallery />
        <AboutMe />
        <Contact />
      </main>
    </LanguageProvider>
  );
}
