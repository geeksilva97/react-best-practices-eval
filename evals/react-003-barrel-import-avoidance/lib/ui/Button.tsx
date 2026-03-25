export function Button({ children, href }: { children: React.ReactNode; href?: string }) {
  if (href) {
    return <a href={href} className="btn">{children}</a>
  }
  return <button className="btn">{children}</button>
}
