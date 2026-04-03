from alembic import op
import sqlalchemy as sa
revision = 'e594b1fc6d18'
down_revision = '0746ef7c47bd'
branch_labels = None
depends_on = None


def upgrade(): 
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('phone', sa.String(length=20), nullable=True))
        batch_op.add_column(sa.Column('address', sa.Text(), nullable=True))
        batch_op.add_column(sa.Column('avatar', sa.String(length=500), nullable=True))

    
def downgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('avatar')
        batch_op.drop_column('address')
        batch_op.drop_column('phone')

    
