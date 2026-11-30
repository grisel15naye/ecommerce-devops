
import { useEffect, useState } from 'react';
import {
  changeQuantity,
  money,
  subtotalCents,
  discountCents,
  totalCents,
  DISCOUNT_PERCENT,
  type Product,
  type Cart
} from './cart';
import { getProducts, createOrder, type Order } from './api';

const art: Record<string,string> = {
  laptop:'M8 10h48v32H8z M3 46h58l-4 5H7z',
  monitor:'M5 7h54v37H5z M32 44v9 M20 54h24',
  keyboard:'M5 18h54v28H5z M12 25h4m4 0h4m4 0h4m4 0h4m4 0h4m4 0h2 M12 33h4m4 0h4m4 0h4m4 0h4m4 0h4 M18 40h28',
  mouse:'M19 28a13 13 0 0 1 26 0v13a13 13 0 0 1-26 0z M32 16v14',
  headphones:'M10 35v-8a22 22 0 0 1 44 0v8 M10 34h9v18h-9z M45 34h9v18h-9z',
  speaker:'M19 5h26v54H19z M32 21a6 6 0 1 0 0 .1 M32 43a9 9 0 1 0 0 .1'
};

function ProductArt({icon}:{icon:string}) {
  return <svg viewBox="0 0 64 64" role="img" aria-label={icon}><path d={art[icon] || art.monitor} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Cart>({});
  const [category, setCategory] = useState('Todos');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  async function load() {
    setLoading(true);
    try {
      setProducts(await getProducts());
      setError('');
    } catch(e) {
      setError(e instanceof Error ? e.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {void load();}, []);

  const categories = ['Todos', ...new Set(products.map(p=>p.category))];

  const filtered = products.filter(p=>(category==='Todos'||p.category===category)&&`${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()));

  const count = Object.values(cart).reduce((n,q)=>n+q,0);

  async function checkout() {
    setBusy(true); setError(''); setOrder(null);
    try {
      const result=await createOrder(cart);
      setOrder(result);
      setCart({});
      await load();
    }
    catch(e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar el pedido');
    }
    finally {
      setBusy(false);
    }
  }

  return <>
    <header>
      <div className="brand">
        <span className="mark">N</span>
        <div>
          NOVA<span className="brand-light">STORE</span>
          <small>TECNOLOGÍA & EXPERIENCIA</small>
        </div>
      </div>
      <span className="demo">LAB · E-COMMERCE DEVOPS</span>
      <a href="#cart" className="cart-link">Carrito <b>{count}</b></a>
    </header>

    <main>
      <section className="hero">
        <div>
          <div className="eyebrow">COLECCIÓN DIGITAL / 01</div>
          <h1>Tecnología para<br/>tu día a día.</h1>
          <p>Explora, selecciona y registra tu pedido en nuestra tienda de demostración.</p>
        </div>
        <div className="hero-symbol" aria-hidden="true">N<span>+</span></div>
      </section>

      <div className="status">
        <span><i/> API REST + PostgreSQL</span>
        <span>React · FastAPI · Docker</span>
      </div>

      {error && <div role="alert" className="alert">
        {error}
        <button onClick={()=>void load()}>Actualizar catálogo</button>
      </div>}

      {order && <div role="status" className="success">
        <strong>¡Pedido registrado!</strong> Total: {money(order.total_cents)} · Código: {order.id}. No se efectuó ningún pago.
      </div>}

      <div className="layout">
        <section>
          <div className="section-heading">
            <div>
              <div className="eyebrow muted">NUESTROS PRODUCTOS</div>
              <h2>Catálogo</h2>
            </div>
            <input
              aria-label="Buscar productos"
              placeholder="Buscar productos..."
              value={search}
              onChange={e=>setSearch(e.target.value)}
            />
          </div>

          <div className="filters">
            {categories.map(c=>
              <button
                key={c}
                className={category===c?'active':''}
                onClick={()=>setCategory(c)}
              >
                {c}
              </button>
            )}
          </div>

          {loading ? <p>Cargando catálogo...</p> :
            <div className="products">
              {filtered.map(p=>
                <article className="product" key={p.id}>
                  <div className={'art art-'+p.icon}>
                    <span>{p.category}</span>
                    <ProductArt icon={p.icon}/>
                  </div>

                  <div className="product-body">
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>

                    <div className="price-row">
                      <strong>{money(p.price_cents)}</strong>
                      <small>{p.stock} en stock</small>
                    </div>

                    <button
                      className="add"
                      disabled={busy||p.stock===0||(cart[p.id]||0)>=p.stock||(cart[p.id]||0)>=99}
                      onClick={()=>{
                        setOrder(null);
                        setCart(old=>changeQuantity(old,p,1));
                      }}
                    >
                      + Agregar al carrito
                    </button>
                  </div>
                </article>
              )}
            </div>
          }

          {!loading&&filtered.length===0&&
            <p>No se encontraron productos.</p>
          }
        </section>

        <aside id="cart">
          <div className="eyebrow muted">TU COMPRA</div>

          <h2>Carrito <span className="count">{count}</span></h2>

          {count===0&&
            <p className="empty">
              Tu carrito está vacío. Agrega un producto para empezar.
            </p>
          }

          {products.filter(p=>cart[p.id]).map(p=>
            <div className="cart-item" key={p.id}>
              <div>
                <strong>{p.name}</strong>
                <small>{money(p.price_cents * cart[p.id])}</small>
              </div>

              <div className="quantity">
                <button
                  disabled={busy}
                  aria-label={'Quitar '+p.name}
                  onClick={()=>setCart(old=>changeQuantity(old,p,-1))}
                >
                  −
                </button>

                <span>{cart[p.id]}</span>

                <button
                  disabled={busy||cart[p.id]>=p.stock||cart[p.id]>=99}
                  aria-label={'Agregar '+p.name}
                  onClick={()=>setCart(old=>changeQuantity(old,p,1))}
                >
                  +
                </button>
              </div>
            </div>
          )}

          {/* ECOM-005: Subtotal sin descuento */}
          <div className="total">
            <span>Subtotal</span>
            <strong>
              {money(subtotalCents(cart, products))}
            </strong>
          </div>

          {/* ECOM-005: Descuento promocional */}
          <div className="total" style={{color: '#16a34a'}}>
            <span>Descuento ({DISCOUNT_PERCENT}%)</span>
            <strong>
              {discountCents(cart, products) > 0 ? '-' : ''}
              {money(discountCents(cart, products))}
            </strong>
          </div>

          {/* ECOM-005: Total final con descuento */}
          <div className="total">
            <span>Total a pagar</span>
            <strong>
              {money(totalCents(cart, products))}
            </strong>
          </div>

          <button
            className="checkout"
            disabled={!count||busy||loading}
            onClick={()=>void checkout()}
          >
            {busy?'Procesando...':'Registrar pedido'}
          </button>

          <p className="note">Compra simulada · Sin pagos reales</p>
        </aside>
      </div>
    </main>

    <footer>Nova Store · Proyecto educativo de desarrollo web y CI/CD</footer>
  </>;
}
