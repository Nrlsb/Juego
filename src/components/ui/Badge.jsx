import './Badge.css';

export function Badge({ children, variant = 'default', className = '', ...props }) {
  const classes = ['ui-badge', `ui-badge--${variant}`, className].filter(Boolean).join(' ');
  return (
    <span className={classes} {...props}>
      {children}
    </span>
  );
}
