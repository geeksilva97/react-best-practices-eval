import type { Metadata } from 'next'
import { getUser } from '@/lib/data'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'App',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getUser()

  return (
    <html lang="en">
      <body>
        <nav>
          <span>Welcome, {user.name}</span>
          <img src={user.avatar} alt={user.name} />
        </nav>
        <main>{children}</main>
      </body>
    </html>
  )
}
