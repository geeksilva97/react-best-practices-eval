export function Tooltip({ children, text }: { children: React.ReactNode; text: string }) {
  return <div className="tooltip" title={text}>{children}</div>
}
