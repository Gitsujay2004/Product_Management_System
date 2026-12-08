import asyncio
import logging

from sqlalchemy import select

from app.core.security import hash_password
from app.core.settings import settings
from app.database.session import AsyncSessionLocal
from app.models.user_model import User

logger = logging.getLogger(__name__)


async def seed_initial_admin() -> None:
    """Create the initial admin account if FIRST_ADMIN_* env vars are provided."""
    username = settings.FIRST_ADMIN_USERNAME
    email = settings.FIRST_ADMIN_EMAIL
    password = settings.FIRST_ADMIN_PASSWORD

    if not (username and email and password):
        logger.info("FIRST_ADMIN_* variables not set; skipping initial admin seed.")
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == email))
        existing_user = result.scalar_one_or_none()
        if existing_user is not None:
            if existing_user.role != "admin":
                existing_user.role = "admin"
                await db.commit()
                logger.info("Promoted existing user %s to admin.", email)
            else:
                logger.info("Initial admin %s already exists.", email)
            return

        admin = User(
            username=username,
            email=email,
            password=hash_password(password),
            role="admin",
            is_active=True,
        )
        db.add(admin)
        await db.commit()
        logger.info("Seeded initial admin user: %s", email)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(seed_initial_admin())
