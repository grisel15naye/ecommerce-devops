import { expect, test } from 'vitest';
import { changeQuantity, totalCents, type Product } from './cart';
const p: Product = {id:1, name:'Mouse', category:'Accesorios', description:'', icon:'mouse', price_cents:8900, stock:2};
test('agrega un producto', () => expect(changeQuantity({}, p, 1)).toEqual({1:1}));
test('respeta stock disponible', () => expect(changeQuantity({1:2}, p, 1)).toEqual({1:2}));
test('elimina producto al llegar a cero', () => expect(changeQuantity({1:1}, p, -1)).toEqual({}));
test('calcula el total en centavos', () => expect(totalCents({1:2}, [p])).toBe(17800));
