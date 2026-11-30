from pydantic import BaseModel, ConfigDict, Field


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    category: str
    description: str
    icon: str
    price_cents: int = Field(gt=0)
    stock: int = Field(ge=0)


class CartLine(BaseModel):
    product_id: int = Field(gt=0, strict=True)
    quantity: int = Field(gt=0, le=99, strict=True)


class Checkout(BaseModel):
    items: list[CartLine] = Field(min_length=1, max_length=50)


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    total_cents: int
    status: str
