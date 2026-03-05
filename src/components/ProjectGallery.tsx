"use client";

import { motion } from "framer-motion";
import { useLanguage } from "../context/LanguageContext";
import { enMessages, zhMessages } from "../../i18n";

interface Project {
  id: number;
  github?: string;
  demo?: string;
  gradient: string;
}

const projects: Project[] = [
  {
    id: 1,
    github: "https://github.com/Userneima/diary-app",
    demo: "https://diary-app-ajrn-j6c3rrsxk-wyc1186164839-9245s-projects.vercel.app/",
    gradient: "from-blue-500/20 to-purple-500/20",
  },
  {
    id: 2,
    github: "https://github.com/Userneima/Redbook",
    demo: "https://redbook-iomy.vercel.app/",
    gradient: "from-emerald-500/20 to-cyan-500/20",
  },
];

export default function ProjectGallery() {
  const { locale } = useLanguage();
  const messages = locale === 'zh-CN' ? zhMessages : enMessages;

  return (
    <section id="projects" className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            {messages.projects_title}
          </h2>
          <p className="text-lg text-muted max-w-2xl">
            {messages.projects_description}
          </p>
        </motion.div>

        {/* Projects Grid - Bento Style */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group relative"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${project.gradient} rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
              
              <div className="relative h-full bg-surface border border-border rounded-2xl p-8 hover:border-border-highlight transition-all duration-500 hover:shadow-2xl hover:shadow-white/5">
                {/* Project Header */}
                <div className="flex items-start justify-between mb-6">
                  <div className="w-12 h-12 rounded-xl bg-surface-highlight border border-border flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-secondary"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                      />
                    </svg>
                  </div>
                  
                  {/* Links */}
                  <div className="flex items-center gap-3">
                    {project.github && (
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted hover:text-primary transition-colors"
                        aria-label="GitHub"
                      >
                        <svg className="w-5 h-5" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg">
                          <path d="M512 12.64c-282.752 0-512 229.216-512 512 0 226.208 146.72 418.144 350.144 485.824 25.6 4.736 35.008-11.104 35.008-24.64 0-12.192-0.48-52.544-0.704-95.328-142.464 30.976-172.512-60.416-172.512-60.416-23.296-59.168-56.832-74.912-56.832-74.912-46.464-31.776 3.52-31.136 3.52-31.136 51.392 3.616 78.464 52.768 78.464 52.768 45.664 78.272 119.776 55.648 148.992 42.56 4.576-33.088 17.856-55.68 32.512-68.48-113.728-12.928-233.28-56.864-233.28-253.024 0-55.904 20-101.568 52.768-137.44-5.312-12.896-22.848-64.96 4.96-135.488 0 0 43.008-13.76 140.832 52.48 40.832-11.36 84.64-17.024 128.16-17.248 43.488 0.192 87.328 5.888 128.256 17.248 97.728-66.24 140.64-52.48 140.64-52.48 27.872 70.528 10.336 122.592 5.024 135.488 32.832 35.84 52.704 81.536 52.704 137.44 0 196.64-119.776 239.936-233.792 252.64 18.368 15.904 34.72 47.04 34.72 94.816 0 68.512-0.608 123.648-0.608 140.512 0 13.632 9.216 29.6 35.168 24.576 203.328-67.776 349.856-259.616 349.856-485.76 0-282.784-229.248-512-512-512z" fill="currentColor"/>
                        </svg>
                      </a>
                    )}
                    {project.demo && (
                      <a
                        href={project.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted hover:text-primary transition-colors"
                        aria-label="Live Demo"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                          />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>

                {/* Project Content */}
                <h3 className="text-2xl font-semibold mb-3 group-hover:text-white transition-colors">
                  {project.id === 1 ? messages.projects_diary_app_title : messages.projects_redbook_title}
                </h3>
                <p className="text-secondary mb-6 leading-relaxed">
                  {project.id === 1 ? messages.projects_diary_app_description : messages.projects_redbook_description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-2">
                  {project.id === 1 
                    ? messages.projects_diary_app_tags.split(', ').map((tag: string) => (
                        <span key={tag} className="px-3 py-1 text-xs text-muted bg-surface-highlight border border-border rounded-full">
                          {tag}
                        </span>
                      ))
                    : messages.projects_redbook_tags.split(', ').map((tag: string) => (
                        <span key={tag} className="px-3 py-1 text-xs text-muted bg-surface-highlight border border-border rounded-full">
                          {tag}
                        </span>
                      ))
                  }
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
