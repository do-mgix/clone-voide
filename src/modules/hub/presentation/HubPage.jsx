import { useEffect, useMemo, useRef, useState } from 'react';
import { applySavedTheme, bindThemeToggle } from '../../../shared/ui/theme.js';
import { WEB_PROJECTS } from '../domain/projects.js';

applySavedTheme();

function ProjectGlyph({ id }) {
  if (id === 'evove') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="12.5" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="18" cy="18" r="4.5" stroke="currentColor" strokeWidth="1.5" />
        <line x1="18" y1="5.5" x2="18" y2="10.5" stroke="currentColor" strokeWidth="1.5" />
        <line x1="28.8" y1="24.2" x2="24.4" y2="21.7" stroke="currentColor" strokeWidth="1.5" />
        <line x1="7.2" y1="24.2" x2="11.6" y2="21.7" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }

  if (id === 'infinitv') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="4.5" y="7.5" width="27" height="19" rx="3.5" stroke="currentColor" strokeWidth="1.5" />
        <rect x="8" y="11" width="16" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="27.5" cy="14" r="1.4" fill="currentColor" />
        <circle cx="27.5" cy="19" r="1.4" fill="currentColor" />
        <line x1="13" y1="26.5" x2="11" y2="30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="23" y1="26.5" x2="25" y2="30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'st-clock') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="6" y="6" width="5" height="5" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="15.5" y="6" width="5" height="5" rx="1" fill="currentColor" />
        <rect x="25" y="6" width="5" height="5" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="6" y="15.5" width="5" height="5" rx="1" fill="currentColor" />
        <rect x="15.5" y="15.5" width="5" height="5" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="25" y="15.5" width="5" height="5" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="6" y="25" width="5" height="5" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="15.5" y="25" width="5" height="5" rx="1" fill="currentColor" opacity="0.28" />
        <rect x="25" y="25" width="5" height="5" rx="1" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M8.5 12.5h19l-1.5 16.5h-16L8.5 12.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 12.5v-1a4.5 4.5 0 0 1 9 0v1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HubPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const searchInputRef = useRef(null);

  useEffect(() => {
    bindThemeToggle();
  }, []);

  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target;
      const isTyping =
        target &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setQuery('');
        searchInputRef.current?.blur();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(WEB_PROJECTS.map((project) => project.category)));
    return ['Todos', ...unique];
  }, []);

  const filteredProjects = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return WEB_PROJECTS.filter((project) => {
      const matchesCategory = activeCategory === 'Todos' || project.category === activeCategory;
      if (!matchesCategory) return false;
      if (!normalized) return true;

      const haystack = [
        project.name,
        project.category,
        project.routeLabel,
        project.description,
        project.meta,
        ...project.stack,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }, [activeCategory, query]);

  return (
    <div className="hub-shell">
      <header className="hub-nav">
        <div className="hub-nav-inner">
          <a href="/" className="hub-brand">
            <span className="nav-logo tomorrow-bold">VOIDE</span>
            <span className="hub-domain">voide.shop</span>
          </a>

          <div className="hub-nav-right">
            <div className="hub-search">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filtrar projetos..."
                aria-label="Filtrar projetos"
              />
              <kbd className="hub-search-kbd" aria-hidden="true">
                /
              </kbd>
            </div>

            <button id="dark-toggle" type="button" title="Alternar tema" aria-label="Alternar tema">
              <span className="toggle-icon icon-sun">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              </span>
              <span className="toggle-icon icon-moon">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="hub-main">
        <section className="hub-hero">
          <div className="hub-hero-copy">
            <div className="hub-kicker">
              <span className="hub-status-dot" aria-hidden="true" />
              <span>voide.shop · projetos web</span>
            </div>
            <h1 className="hub-title tomorrow-semibold">Seletor de projetos</h1>
            <p className="hub-subtitle">
              Acesso direto às aplicações web hospedadas na VOIDE. Escolha um projeto abaixo para abrir.
            </p>
          </div>

          <div className="hub-stats" aria-label="Resumo do hub">
            <div className="hub-stat">
              <strong className="tomorrow-bold">{String(WEB_PROJECTS.length).padStart(2, '0')}</strong>
              <span>projetos no ar</span>
            </div>
            <div className="hub-stat-divider" aria-hidden="true" />
            <div className="hub-stat">
              <strong className="tomorrow-bold">{String(filteredProjects.length).padStart(2, '0')}</strong>
              <span>exibidos</span>
            </div>
          </div>
        </section>

        <section className="hub-toolbar" aria-label="Filtros por categoria">
          <div className="hub-filters" role="tablist">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={activeCategory === category}
                className={`hub-filter-btn${activeCategory === category ? ' active' : ''}`}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        <section className="hub-grid-section" aria-label="Lista de projetos">
          {filteredProjects.length > 0 ? (
            <div className="hub-grid">
              {filteredProjects.map((project) => (
                <a
                  key={project.id}
                  href={project.href}
                  className={`hub-card hub-card--${project.accent}`}
                >
                  <div className="hub-card-top">
                    <div className="hub-card-meta-left">
                      <span className="hub-card-index tomorrow-medium">{project.index}</span>
                      <span className="hub-card-category">{project.category}</span>
                    </div>
                    <div className="hub-card-glyph">
                      <ProjectGlyph id={project.id} />
                    </div>
                  </div>

                  <div className="hub-card-body">
                    <div className="hub-card-heading">
                      <h2 className="hub-card-title tomorrow-semibold">{project.name}</h2>
                      <span className="hub-card-route">{project.routeLabel}</span>
                    </div>
                    <p className="hub-card-desc">{project.description}</p>
                  </div>

                  <div className="hub-card-footer">
                    <div className="hub-card-tags">
                      {project.stack.map((tech) => (
                        <span key={tech} className="hub-tag">
                          {tech}
                        </span>
                      ))}
                    </div>
                    <span className="hub-card-cta">
                      <span>Abrir</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    </span>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="hub-empty">
              <p>Nenhum projeto encontrado para “{query}”.</p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setQuery('');
                  setActiveCategory('Todos');
                }}
              >
                Limpar filtros
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="hub-footer">
        <div className="hub-footer-inner">
          <span className="hub-footer-copy">© {new Date().getFullYear()} VOIDE · voide.shop</span>
          <div className="hub-footer-links">
            {WEB_PROJECTS.map((project) => (
              <a key={project.id} href={project.href}>
                {project.name}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
