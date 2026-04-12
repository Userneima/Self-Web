"use client";

import { motion } from "framer-motion";
import { useLanguage } from "../context/LanguageContext";
import { enMessages, zhMessages } from "../../i18n";

type ProjectMessageKey = keyof typeof enMessages;

interface Project {
  id: string;
  eyebrowKey: ProjectMessageKey;
  titleKey: ProjectMessageKey;
  descriptionKey: ProjectMessageKey;
  storyKey: ProjectMessageKey;
  decisionKey: ProjectMessageKey;
  learningKey: ProjectMessageKey;
  tagsKey: ProjectMessageKey;
  github?: string;
  demo?: string;
  gradient: string;
}

const projects: Project[] = [
  {
    id: "glimmer",
    eyebrowKey: "projects_glimmer_eyebrow",
    titleKey: "projects_glimmer_title",
    descriptionKey: "projects_glimmer_description",
    storyKey: "projects_glimmer_story",
    decisionKey: "projects_glimmer_decision",
    learningKey: "projects_glimmer_learning",
    tagsKey: "projects_glimmer_tags",
    github: "https://github.com/Userneima/Glimmer",
    demo: "https://glimmer-diary.vercel.app/",
    gradient: "from-blue-500/20 to-purple-500/20",
  },
  {
    id: "procollector",
    eyebrowKey: "projects_procollector_eyebrow",
    titleKey: "projects_procollector_title",
    descriptionKey: "projects_procollector_description",
    storyKey: "projects_procollector_story",
    decisionKey: "projects_procollector_decision",
    learningKey: "projects_procollector_learning",
    tagsKey: "projects_procollector_tags",
    github: "https://github.com/Userneima/Procollector",
    gradient: "from-fuchsia-500/20 to-pink-500/20",
  },
  {
    id: "verbalab",
    eyebrowKey: "projects_verbalab_eyebrow",
    titleKey: "projects_verbalab_title",
    descriptionKey: "projects_verbalab_description",
    storyKey: "projects_verbalab_story",
    decisionKey: "projects_verbalab_decision",
    learningKey: "projects_verbalab_learning",
    tagsKey: "projects_verbalab_tags",
    github: "https://github.com/Userneima/VerbaLab",
    demo: "https://verbalab-elis.vercel.app/",
    gradient: "from-amber-500/20 to-rose-500/20",
  },
  {
    id: "fluentflow",
    eyebrowKey: "projects_fluentflow_eyebrow",
    titleKey: "projects_fluentflow_title",
    descriptionKey: "projects_fluentflow_description",
    storyKey: "projects_fluentflow_story",
    decisionKey: "projects_fluentflow_decision",
    learningKey: "projects_fluentflow_learning",
    tagsKey: "projects_fluentflow_tags",
    github: "https://github.com/Userneima/fluentflow",
    gradient: "from-sky-500/20 to-indigo-500/20",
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
        </motion.div>

        {/* Projects Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {projects.map((project, index) => (
            <motion.a
              key={project.id}
              href={`#project-${project.id}`}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group relative block"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${project.gradient} rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
              
              <div className="relative h-full bg-surface border border-border rounded-2xl p-6 hover:border-border-highlight transition-all duration-500 hover:shadow-2xl hover:shadow-white/5">
                <div className="flex items-start justify-between mb-5">
                  <div>
                    <span className="inline-flex items-center rounded-full border border-border bg-surface-highlight px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                      {messages[project.eyebrowKey]}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {project.github && (
                      <span
                        className="text-muted hover:text-primary transition-colors"
                        aria-label="GitHub"
                      >
                        <svg className="w-5 h-5" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg">
                          <path d="M512 12.64c-282.752 0-512 229.216-512 512 0 226.208 146.72 418.144 350.144 485.824 25.6 4.736 35.008-11.104 35.008-24.64 0-12.192-0.48-52.544-0.704-95.328-142.464 30.976-172.512-60.416-172.512-60.416-23.296-59.168-56.832-74.912-56.832-74.912-46.464-31.776 3.52-31.136 3.52-31.136 51.392 3.616 78.464 52.768 78.464 52.768 45.664 78.272 119.776 55.648 148.992 42.56 4.576-33.088 17.856-55.68 32.512-68.48-113.728-12.928-233.28-56.864-233.28-253.024 0-55.904 20-101.568 52.768-137.44-5.312-12.896-22.848-64.96 4.96-135.488 0 0 43.008-13.76 140.832 52.48 40.832-11.36 84.64-17.024 128.16-17.248 43.488 0.192 87.328 5.888 128.256 17.248 97.728-66.24 140.64-52.48 140.64-52.48 27.872 70.528 10.336 122.592 5.024 135.488 32.832 35.84 52.704 81.536 52.704 137.44 0 196.64-119.776 239.936-233.792 252.64 18.368 15.904 34.72 47.04 34.72 94.816 0 68.512-0.608 123.648-0.608 140.512 0 13.632 9.216 29.6 35.168 24.576 203.328-67.776 349.856-259.616 349.856-485.76 0-282.784-229.248-512-512-512z" fill="currentColor"/>
                        </svg>
                      </span>
                    )}
                    {project.demo && (
                      <span
                        className="text-muted transition-colors"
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
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-2xl font-semibold mb-3 group-hover:text-white transition-colors">
                  {messages[project.titleKey]}
                </h3>
                <p className="text-sm text-secondary leading-relaxed min-h-[4.5rem]">
                  {messages[project.descriptionKey]}
                </p>

                <div className="flex flex-wrap gap-2 mb-5">
                  {messages[project.tagsKey].split(', ').map((tag: string) => (
                    <span key={tag} className="px-3 py-1 text-xs text-muted bg-surface-highlight border border-border rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-auto pt-4 border-t border-border">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
                    {messages.projects_open_case_label}
                    <svg className="w-4 h-4 transition-transform duration-300 group-hover:translate-y-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  </span>
                </div>
              </div>
            </motion.a>
          ))}
        </div>

        {/* Deeper Case Studies */}
        <div className="mt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-10"
          >
            <span className="inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted mb-4">
              {messages.projects_detail_eyebrow}
            </span>
            <h3 className="text-3xl md:text-4xl font-semibold mb-3">
              {messages.projects_detail_title}
            </h3>
            <p className="max-w-3xl text-secondary leading-relaxed">
              {messages.projects_detail_description}
            </p>
          </motion.div>

          <div className="space-y-6">
            {projects.map((project, index) => (
              <motion.article
                id={`project-${project.id}`}
                key={`${project.id}-detail`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.06 }}
                className="scroll-mt-28 group relative"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${project.gradient} rounded-3xl blur-2xl opacity-20`} />

                <div className="relative rounded-3xl border border-border bg-surface px-8 py-8 md:px-10 md:py-10">
                  <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between mb-8">
                    <div className="max-w-2xl">
                      <span className="inline-flex items-center rounded-full border border-border bg-surface-highlight px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted mb-4">
                        {messages[project.eyebrowKey]}
                      </span>
                      <h4 className="text-3xl font-semibold mb-3">{messages[project.titleKey]}</h4>
                      <p className="text-secondary leading-relaxed">
                        {messages[project.descriptionKey]}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 md:justify-end">
                      {project.github && (
                        <a
                          href={project.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-highlight px-4 py-2 text-sm text-secondary transition-colors hover:text-primary"
                        >
                          GitHub
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M14 5h5m0 0v5m0-5L10 14"
                            />
                          </svg>
                        </a>
                      )}
                      {project.demo && (
                        <a
                          href={project.demo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-highlight px-4 py-2 text-sm text-secondary transition-colors hover:text-primary"
                        >
                          Live Demo
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M14 5h5m0 0v5m0-5L10 14"
                            />
                          </svg>
                        </a>
                      )}
                      <a
                        href="#projects"
                        className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:text-primary"
                      >
                        {messages.projects_back_to_overview}
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-border bg-surface-highlight/60 p-5">
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted mb-3">
                        {messages.projects_story_label}
                      </p>
                      <p className="text-sm text-secondary leading-relaxed">
                        {messages[project.storyKey]}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface-highlight/60 p-5">
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted mb-3">
                        {messages.projects_decision_label}
                      </p>
                      <p className="text-sm text-secondary leading-relaxed">
                        {messages[project.decisionKey]}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface-highlight/60 p-5">
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted mb-3">
                        {messages.projects_learning_label}
                      </p>
                      <p className="text-sm text-secondary leading-relaxed">
                        {messages[project.learningKey]}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
