'use client'

import { useState } from 'react'

interface Product {
  id: number
  name: string
  price: number
}

const products: Product[] = [
  { id: 1, name: 'Laptop', price: 999 },
  { id: 2, name: 'Phone', price: 699 },
  { id: 3, name: 'Tablet', price: 499 },
  { id: 4, name: 'Watch', price: 299 },
]

export default function ProductList() {
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [sortAsc, setSortAsc] = useState(true)

  const sorted = [...products].sort((a, b) =>
    sortAsc ? a.price - b.price : b.price - a.price
  )

  function ProductCard({ product }: { product: Product }) {
    return (
      <div className="card">
        <h3>{product.name}</h3>
        <p>${product.price}</p>
        <input
          type="number"
          value={quantities[product.id] || 0}
          onChange={(e) =>
            setQuantities({ ...quantities, [product.id]: Number(e.target.value) })
          }
          placeholder="Qty"
        />
      </div>
    )
  }

  return (
    <div>
      <h1>Products</h1>
      <button onClick={() => setSortAsc(!sortAsc)}>
        Sort by price ({sortAsc ? 'asc' : 'desc'})
      </button>
      <div>
        {sorted.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}
