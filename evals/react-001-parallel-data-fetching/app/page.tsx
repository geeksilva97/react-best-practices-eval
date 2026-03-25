import Dashboard from './Dashboard'

export const dynamic = 'force-dynamic'

// Existing helper that fetches page configuration
async function getPageConfig() {
  const config = await fetch('https://api.example.com/config').then(r => r.json())
  const theme = await fetch('https://api.example.com/theme').then(r => r.json())
  return { config, theme }
}

export default async function Page() {
  const { config, theme } = await getPageConfig()

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Theme: {theme.name}</p>
      <Dashboard />
    </div>
  )
}
