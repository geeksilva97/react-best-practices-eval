// Fast database lookup - returns in ~50ms
export async function getProduct(id: string) {
  const res = await fetch(`https://api.example.com/products/${id}`)
  return res.json()
}

// Slow external API - returns in ~2000ms
export async function getReviews(productId: string) {
  const res = await fetch(`https://api.example.com/reviews?product=${productId}`)
  return res.json()
}
