export async function getUser() {
  const res = await fetch('https://api.example.com/user/me')
  return res.json()
}
