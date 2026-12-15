import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

export function LanguageSwitcher({
  locale,
  onChange,
  label,
}: {
  locale: 'it' | 'en';
  onChange: (next: 'it' | 'en') => void;
  label: string;
}) {
  return (
    <div className="sm-lang-switcher" role="group" aria-label={label}>
      <button
        type="button"
        className="sm-lang-btn"
        aria-pressed={locale === 'it'}
        onClick={() => onChange('it')}
      >
        IT
      </button>
      <button
        type="button"
        className="sm-lang-btn"
        aria-pressed={locale === 'en'}
        onClick={() => onChange('en')}
      >
        EN
      </button>
    </div>
  );
}

export interface NavItem {
  id: string;
  label: string;
}

export function PortalShell({
  theme,
  brandTitle,
  portalBadge,
  userSummary,
  signOutLabel,
  onSignOut,
  locale,
  onLocaleChange,
  languageLabel,
  navItems,
  activeNavId,
  onSelectNav,
  children,
}: {
  theme: 'web' | 'admin';
  brandTitle: string;
  portalBadge: string;
  userSummary: string;
  signOutLabel: string;
  onSignOut: () => void;
  locale: 'it' | 'en';
  onLocaleChange: (next: 'it' | 'en') => void;
  languageLabel: string;
  navItems: NavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="sm-shell" data-portal-theme={theme}>
      <header className="sm-header">
        <div className="sm-header-brand">
          <span className="sm-brand-mark" aria-hidden="true">
            SM
          </span>
          <h1 className="sm-brand-title">{brandTitle}</h1>
          <Badge tone="accent">{portalBadge}</Badge>
        </div>

        <div className="sm-header-actions">
          <span className="sm-user-chip">{userSummary}</span>
          <LanguageSwitcher
            locale={locale}
            onChange={onLocaleChange}
            label={languageLabel}
          />
          <Button variant="secondary" size="sm" onClick={onSignOut}>
            {signOutLabel}
          </Button>
        </div>
      </header>

      <nav className="sm-nav-bar" aria-label={portalBadge}>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className="sm-nav-tab"
            aria-current={item.id === activeNavId ? 'page' : undefined}
            onClick={() => onSelectNav(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <main className="sm-main">{children}</main>
    </div>
  );
}

export function Card({
  title,
  subtitle,
  actions,
  className = '',
  children,
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`sm-card ${className}`.trim()}>
      {(title || subtitle || actions) && (
        <div className="sm-card-header">
          <div>
            {title && <h2 className="sm-card-title">{title}</h2>}
            {subtitle && <p className="sm-card-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="sm-row">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md';
}) {
  const classes = [
    'sm-btn',
    `sm-btn-${variant}`,
    size === 'sm' ? 'sm-btn-sm' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return <button {...props} className={classes} />;
}

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'accent' | 'success' | 'warn' | 'danger' | 'neutral';
  children: ReactNode;
}) {
  return <span className={`sm-badge sm-badge-${tone}`}>{children}</span>;
}

export function Alert({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  return (
    <div
      className={`sm-alert sm-alert-${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="sm-empty">
      <p className="sm-empty-title">{title}</p>
      <p className="sm-empty-body">{body}</p>
      {action}
    </div>
  );
}

export function InputField({
  id,
  label,
  help,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  help?: string;
}) {
  return (
    <div className="sm-field">
      <label className="sm-label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="sm-input" {...props} />
      {help && <span className="sm-help">{help}</span>}
    </div>
  );
}

export function SelectField({
  id,
  label,
  help,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <div className="sm-field">
      <label className="sm-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} className="sm-select" {...props}>
        {children}
      </select>
      {help && <span className="sm-help">{help}</span>}
    </div>
  );
}

export function TextareaField({
  id,
  label,
  help,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  help?: string;
}) {
  return (
    <div className="sm-field">
      <label className="sm-label" htmlFor={id}>
        {label}
      </label>
      <textarea id={id} className="sm-textarea" {...props} />
      {help && <span className="sm-help">{help}</span>}
    </div>
  );
}

export function Modal({
  title,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="sm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="sm-modal">
        <div className="sm-card-header">
          <h2 className="sm-card-title">{title}</h2>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
