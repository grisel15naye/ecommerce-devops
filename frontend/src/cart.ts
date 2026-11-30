
export interface Product {
    id: number;
    name: string;
    category: string;
    description: string;
    icon: string;
    price_cents: number;
    stock: number;
}

export type Cart = Record<number, number>;

export const DISCOUNT_PERCENT = 10;


// Agregar o quitar productos del carrito
export function changeQuantity(
    cart: Cart,
    product: Product,
    delta: number
): Cart {

    const quantity = Math.max(
        0,
        Math.min(
            product.stock,
            99,
            (cart[product.id] || 0) + delta
        )
    );

    const next = {...cart};

    if (quantity === 0) {
        delete next[product.id];
    } else {
        next[product.id] = quantity;
    }

    return next;
}


// Calcular subtotal sin descuento
export function subtotalCents(
    cart: Cart,
    products: Product[]
): number {

    return products.reduce(
        (total, product) =>
            total +
            product.price_cents *
            (cart[product.id] || 0),
        0
    );
}


// ECOM-005: Calcular descuento promocional
export function discountCents(
    cart: Cart,
    products: Product[]
): number {

    const subtotal = subtotalCents(cart, products);

    return Math.floor(
        (subtotal * DISCOUNT_PERCENT + 50) / 100
    );
}


// Calcular total final con descuento
export function totalCents(
    cart: Cart,
    products: Product[]
): number {

    const subtotal = subtotalCents(cart, products);
    const discount = discountCents(cart, products);

    return subtotal - discount;
}


// Formatear moneda peruana
export function money(cents: number): string {

    return new Intl.NumberFormat('es-PE', {
        style: 'currency',
        currency: 'PEN'
    }).format(cents / 100);
}
