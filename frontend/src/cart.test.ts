
import { expect, test } from 'vitest';
import { changeQuantity, totalCents, type Product } from './cart';

const p: Product = {
    id: 1,
    name: 'Mouse',
    category: 'Accesorios',
    description: '',
    icon: 'mouse',
    price_cents: 8900,
    stock: 2
};

// Validar que se agregue un producto al carrito
test('agrega un producto', () => {
    expect(changeQuantity({}, p, 1)).toEqual({1: 1});
});

// Validar que no se supere el stock disponible
test('respeta stock disponible', () => {
    expect(changeQuantity({1: 2}, p, 1)).toEqual({1: 2});
});

// Validar la eliminación de productos
test('elimina producto al llegar a cero', () => {
    expect(changeQuantity({1: 1}, p, -1)).toEqual({});
});

// ECOM-005: Validar descuento promocional del 10%
test('aplica descuento promocional del 10%', () => {
    expect(totalCents({1: 2}, [p])).toBe(16020);
});

// Validar un carrito sin productos
test('carrito vacio mantiene total cero', () => {
    expect(totalCents({}, [p])).toBe(0);
});

// Validar el redondeo monetario del descuento
test('redondea el descuento al centavo mas cercano', () => {
    const product = {
        ...p,
        price_cents: 105
    };

    expect(totalCents({1: 1}, [product])).toBe(94);
});
