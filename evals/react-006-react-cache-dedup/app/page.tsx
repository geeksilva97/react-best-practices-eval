import { getUser } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const user = await getUser()

  return (
    <div>
      <h1>Profile</h1>
      <div>
        <img src={user.avatar} alt={user.name} width={100} height={100} />
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <p>Role: {user.role}</p>
        <p>Joined: {user.joinedAt}</p>
      </div>
    </div>
  )
}
