
import os
from contextlib import asynccontextmanager
from uuid import uuid4
from fastapi import FastAPI, HTTPException, Depends
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import sessionmaker, Session
from .models import Base, Product, Order, OrderLine
from .schemas import ProductOut, Checkout, OrderOut
from .seed import seed


def calculate_discount(subtotal_cents: int) -> int:
    """
    ECOM-005:
    Calcula un descuento del 10%,
    redondeado al centavo más cercano.
    """
    return (subtotal_cents + 5) // 10


def create_app(database_url: str | None = None) -> FastAPI:

    url = database_url or os.getenv(
        'DATABASE_URL',
        'sqlite:///./ecommerce.db'
    )

    engine = create_engine(url, pool_pre_ping=True)

    sessions = sessionmaker(
        bind=engine,
        expire_on_commit=False
    )

    @asynccontextmanager
    async def lifespan(_app):
        Base.metadata.create_all(engine)

        with sessions() as session:
            seed(session)

        yield
        engine.dispose()

    app = FastAPI(
        title='Ecommerce DevOps API',
        version='1.1.0',
        lifespan=lifespan
    )

    def get_db():
        with sessions() as session:
            yield session

    @app.get('/api/health')
    def health(db: Session = Depends(get_db)):
        db.execute(text('SELECT 1'))

        return {
            'status': 'ok',
            'database': 'connected'
        }

    @app.get('/api/products', response_model=list[ProductOut])
    def products(db: Session = Depends(get_db)):
        return db.scalars(
            select(Product).order_by(Product.id)
        ).all()

    @app.post(
        '/api/orders',
        response_model=OrderOut,
        status_code=201
    )
    def checkout(
        payload: Checkout,
        db: Session = Depends(get_db)
    ):

        quantities: dict[int, int] = {}

        for item in payload.items:
            quantities[item.product_id] = (
                quantities.get(item.product_id, 0)
                + item.quantity
            )

        if any(q > 99 for q in quantities.values()):
            raise HTTPException(
                422,
                'Máximo 99 unidades por producto'
            )

        with db.begin():

            rows = db.scalars(
                select(Product)
                .where(Product.id.in_(quantities))
                .order_by(Product.id)
                .with_for_update()
            ).all()

            if len(rows) != len(quantities):
                raise HTTPException(
                    404,
                    'Producto no encontrado'
                )

            order = Order(
                id=str(uuid4()),
                total_cents=0,
                status='confirmed'
            )

            subtotal_cents = 0

            for product in rows:

                qty = quantities[product.id]

                if product.stock < qty:
                    raise HTTPException(
                        409,
                        f'Stock insuficiente: {product.name}'
                    )

                product.stock -= qty

                subtotal_cents += qty * product.price_cents

                order.lines.append(
                    OrderLine(
                        product_id=product.id,
                        quantity=qty,
                        unit_price_cents=product.price_cents
                    )
                )

            # ECOM-005: Aplicar descuento promocional
            discount_cents = calculate_discount(
                subtotal_cents
            )

            order.total_cents = (
                subtotal_cents - discount_cents
            )

            db.add(order)

        return order

    return app


app = create_app()
