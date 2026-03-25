export interface Product {
  id: number
  name: string
  price: number
  description: string
}

// Generate 10,000 products for testing
export const PRODUCTS: Product[] = Array.from({ length: 10000 }, (_, i) => ({
  id: i + 1,
  name: `Product ${i + 1} ${['Widget', 'Gadget', 'Tool', 'Device', 'Component'][i % 5]}`,
  price: Math.round((Math.random() * 100 + 1) * 100) / 100,
  description: `Description for product ${i + 1}. This is a high-quality item in our catalog.`,
}))
