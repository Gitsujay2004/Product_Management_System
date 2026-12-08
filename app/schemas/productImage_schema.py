from uuid import UUID
from pydantic import BaseModel, HttpUrl


class ProductImageCreate(BaseModel):
    product_id: UUID
    url: HttpUrl
    is_primary: bool = False


class ProductImageUpdate(BaseModel):
    product_id: UUID
    url: HttpUrl
    is_primary: bool = False
