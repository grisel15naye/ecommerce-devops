import type { Product, Cart } from './cart';
export interface Order { id: string; total_cents: number; status: string }
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(typeof error.detail === 'string' ? error.detail : 'No se pudo completar la operación.');
  }
  return response.json() as Promise<T>;
}
export const getProducts = () => request<Product[]>('/api/products');
export const createOrder = (cart: Cart) => request<Order>('/api/orders', {
  method:'POST', headers:{'Content-Type':'application/json'},
  body:JSON.stringify({items:Object.entries(cart).map(([id, quantity]) => ({product_id:Number(id), quantity}))})
});
