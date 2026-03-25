import { NextResponse } from 'next/server'

async function saveOrder(data: Record<string, unknown>) {
  // Simulates database write - fast (~50ms)
  const res = await fetch('https://api.example.com/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  })
  return res.json()
}

async function sendConfirmationEmail(orderId: string, email: string) {
  // Simulates email API call - slow (~1500ms)
  await fetch('https://api.example.com/email/send', {
    method: 'POST',
    body: JSON.stringify({ orderId, email, template: 'order-confirmation' }),
  })
}

export async function POST(request: Request) {
  const data = await request.json()

  const order = await saveOrder(data)
  await sendConfirmationEmail(order.id, data.email)

  return NextResponse.json({ success: true, orderId: order.id })
}
