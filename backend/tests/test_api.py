
import pytest
from fastapi.testclient import TestClient
from app.main import create_app


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(f'sqlite:///{tmp_path / "test.db"}')) as c:
        yield c


def test_health(client):
    assert client.get('/api/health').json()['status'] == 'ok'


def test_products(client):
    response = client.get('/api/products')
    assert response.status_code == 200
    assert len(response.json()) == 6


def test_product_price(client):
    assert all(
        p['price_cents'] > 0
        for p in client.get('/api/products').json()
    )


def test_product_stock(client):
    assert all(
        p['stock'] >= 0
        for p in client.get('/api/products').json()
    )


def test_checkout_calculates_total_and_stock(client):
    p = client.get('/api/products').json()[0]

    result = client.post('/api/orders', json={
        'items': [
            {'product_id': p['id'], 'quantity': 2}
        ]
    })

    # ECOM-005: Descuento promocional del 10%
    subtotal = 2 * p['price_cents']
    discount = (subtotal + 5) // 10
    expected_total = subtotal - discount

    assert result.status_code == 201
    assert result.json()['total_cents'] == expected_total

    # Verificar que el stock se actualice correctamente
    assert client.get('/api/products').json()[0]['stock'] == p['stock'] - 2


def test_checkout_rejects_insufficient_stock_atomically(client):
    p, q, *_ = client.get('/api/products').json()

    result = client.post('/api/orders', json={
        'items': [
            {'product_id': p['id'], 'quantity': 1},
            {'product_id': q['id'], 'quantity': 99}
        ]
    })

    assert result.status_code == 409
    assert client.get('/api/products').json()[0]['stock'] == p['stock']


@pytest.mark.parametrize('items', [
    [],
    [{'product_id': 1, 'quantity': 0}],
    [{'product_id': 1, 'quantity': -1}]
])
def test_invalid_cart(client, items):
    assert client.post(
        '/api/orders',
        json={'items': items}
    ).status_code == 422


def test_unknown_product(client):
    result = client.post('/api/orders', json={
        'items': [
            {'product_id': 9999, 'quantity': 1}
        ]
    })

    assert result.status_code == 404


def test_duplicate_items_cannot_bypass_stock(client):
    p = client.get('/api/products').json()[0]

    result = client.post('/api/orders', json={
        'items': [
            {'product_id': p['id'], 'quantity': p['stock']},
            {'product_id': p['id'], 'quantity': 1}
        ]
    })

    assert result.status_code == 409
