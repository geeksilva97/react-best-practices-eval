'use client'

import { useState } from 'react'
import { PRODUCTS } from '@/lib/products'

export default function SearchPage() {
  const [query, setQuery] = useState('')

  const filtered = PRODUCTS.filter(product =>
    product.name.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div>
      <h1>Product Search</h1>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products..."
      />
      <p>{filtered.length} results</p>
      <ul>
        {filtered.map(product => (
          <li key={product.id}>
            <strong>{product.name}</strong> - ${product.price}
            <p>{product.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
