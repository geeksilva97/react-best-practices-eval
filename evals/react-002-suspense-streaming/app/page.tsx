import { getProduct, getReviews } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ProductPage() {
  const product = await getProduct('prod-1')
  const reviews = await getReviews('prod-1')

  return (
    <div>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <p>Price: ${product.price}</p>

      <section>
        <h2>Customer Reviews ({reviews.length})</h2>
        <ul>
          {reviews.map((review: { id: string; author: string; text: string; rating: number }) => (
            <li key={review.id}>
              <strong>{review.author}</strong> ({review.rating}/5)
              <p>{review.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
