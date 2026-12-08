"""add indexes, cascades, and widen product_image url

Revision ID: 0002_indexes_cascades
Revises: 6722683572a5
Create Date: 2026-12-07 22:10:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0002_indexes_cascades"
down_revision: Union[str, Sequence[str], None] = "6722683572a5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add indexes, cascade foreign keys, and widen product image URL column."""
    op.create_index("ix_products_category_id", "products", ["category_id"], unique=False)
    op.create_index("ix_products_price", "products", ["price"], unique=False)
    op.create_index("ix_products_status", "products", ["status"], unique=False)
    op.create_index("ix_sessions_user_id", "sessions", ["user_id"], unique=False)
    op.create_index("ix_product_image_product_id", "product_image", ["product_id"], unique=False)

    op.alter_column(
        "product_image",
        "url",
        existing_type=sa.String(length=100),
        type_=sa.String(length=500),
        existing_nullable=False,
    )

    op.drop_constraint("sessions_user_id_fkey", "sessions", type_="foreignkey")
    op.create_foreign_key(
        "sessions_user_id_fkey",
        "sessions",
        "users",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )

    op.drop_constraint("product_image_product_id_fkey", "product_image", type_="foreignkey")
    op.create_foreign_key(
        "product_image_product_id_fkey",
        "product_image",
        "products",
        ["product_id"],
        ["id"],
        ondelete="CASCADE",
    )


def downgrade() -> None:
    """Revert indexes, cascade foreign keys, and URL column width."""
    op.drop_constraint("product_image_product_id_fkey", "product_image", type_="foreignkey")
    op.create_foreign_key(
        "product_image_product_id_fkey",
        "product_image",
        "products",
        ["product_id"],
        ["id"],
    )

    op.drop_constraint("sessions_user_id_fkey", "sessions", type_="foreignkey")
    op.create_foreign_key(
        "sessions_user_id_fkey",
        "sessions",
        "users",
        ["user_id"],
        ["id"],
    )

    op.alter_column(
        "product_image",
        "url",
        existing_type=sa.String(length=500),
        type_=sa.String(length=100),
        existing_nullable=False,
    )

    op.drop_index("ix_product_image_product_id", table_name="product_image")
    op.drop_index("ix_sessions_user_id", table_name="sessions")
    op.drop_index("ix_products_status", table_name="products")
    op.drop_index("ix_products_price", table_name="products")
    op.drop_index("ix_products_category_id", table_name="products")
