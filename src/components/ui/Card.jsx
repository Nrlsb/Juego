import './Card.css';

export function Card({ children, variant = 'default', className = '', ...props }) {
  const classes = ['ui-card', variant !== 'default' ? `ui-card--${variant}` : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={classes} {...props}>
      {children}
    </section>
  );
}

export function CardHeader({ children, className = '' }) {
  return <header className={`ui-card__header ${className}`}>{children}</header>;
}

export function CardTitle({ children, as: Tag = 'h2', className = '' }) {
  return <Tag className={`ui-card__title ${className}`}>{children}</Tag>;
}

export function CardSubtitle({ children, className = '' }) {
  return <p className={`ui-card__subtitle ${className}`}>{children}</p>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`ui-card__body ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <footer className={`ui-card__footer ${className}`}>{children}</footer>;
}
