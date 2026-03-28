"""Add purpose to products

Revision ID: d4e2f8a1b3c5
Revises: c0bab1eb4416
Create Date: 2026-03-28

"""
from alembic import op
import sqlalchemy as sa


revision = "d4e2f8a1b3c5"
down_revision = "c0bab1eb4416"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("products", schema=None) as batch_op:
        batch_op.add_column(sa.Column("purpose", sa.String(length=100), nullable=True))


def downgrade():
    with op.batch_alter_table("products", schema=None) as batch_op:
        batch_op.drop_column("purpose")
