from sqlalchemy import select
from .models import Product

PRODUCTS = [
    ('Laptop Pro 14', 'Computación', 'Pantalla 14 pulgadas · 16 GB RAM', 'laptop', 259900, 8),
    ('Monitor Studio 27', 'Computación', 'IPS · Full HD · 75 Hz', 'monitor', 69900, 12),
    ('Teclado Mecánico', 'Accesorios', 'Switch táctil · USB-C', 'keyboard', 15900, 18),
    ('Mouse Wireless', 'Accesorios', 'Conexión 2.4 GHz · ergonómico', 'mouse', 8900, 25),
    ('Audífonos Air', 'Audio', 'Bluetooth · hasta 30 horas', 'headphones', 21900, 10),
    ('Parlante Mini', 'Audio', 'Portátil · conexión Bluetooth', 'speaker', 12900, 14),
]


def seed(session):
    if session.scalar(select(Product.id).limit(1)) is None:
        for name, category, description, icon, price, stock in PRODUCTS:
            session.add(Product(name=name, category=category, description=description,
                                icon=icon, price_cents=price, stock=stock))
        session.commit()
