from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.security import hash_password, verify_password
from src.modules.auth.model import OAuthAccount, RevokedToken
from src.modules.users.model import User
from src.modules.users.service import get_user_by_email, get_user_by_id


async def register_user(
    db: AsyncSession,
    name: str,
    email: str,
    password: str,
) -> User:
    existing_user = await get_user_by_email(db, email)
    if existing_user:
        raise ValueError("A user with this email already exists")

    user = User(
        name=name.strip(),
        email=email.lower(),
        hashed_password=hash_password(password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(
    db: AsyncSession,
    email: str,
    password: str,
) -> User | None:
    user = await get_user_by_email(db, email)
    if not user or not verify_password(password, user.hashed_password):
        return None
    return user


async def is_token_revoked(db: AsyncSession, token: str) -> bool:
    result = await db.execute(select(RevokedToken).where(RevokedToken.token == token))
    return result.scalar_one_or_none() is not None


async def revoke_token(db: AsyncSession, token: str, expires_at: datetime) -> None:
    if await is_token_revoked(db, token):
        return

    db.add(RevokedToken(token=token, expires_at=expires_at))
    await db.commit()


async def remove_expired_revoked_tokens(db: AsyncSession) -> None:
    result = await db.execute(
        select(RevokedToken).where(RevokedToken.expires_at <= datetime.now(timezone.utc))
    )
    for token in result.scalars().all():
        await db.delete(token)
    await db.commit()


async def get_or_create_oauth_user(
    db: AsyncSession,
    provider: str,
    provider_user_id: str,
    email: str | None,
    name: str | None,
    photo_url: str | None = None,
) -> User:
    account_result = await db.execute(
        select(OAuthAccount).where(
            OAuthAccount.provider == provider,
            OAuthAccount.provider_user_id == provider_user_id,
        )
    )
    account = account_result.scalar_one_or_none()
    if account:
        user = await get_user_by_id(db, account.user_id)
        if user:
            return user

    clean_email = email.lower() if email else f"{provider_user_id}@{provider}.local"
    user = await get_user_by_email(db, clean_email)
    if not user:
        user = User(
            name=name or clean_email.split("@")[0],
            email=clean_email,
            photo_url=photo_url,
        )
        db.add(user)
        await db.flush()

    db.add(
        OAuthAccount(
            user_id=user.id,
            provider=provider,
            provider_user_id=provider_user_id,
        )
    )

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        user = await get_user_by_email(db, clean_email)
        if user:
            return user
        raise

    await db.refresh(user)
    return user
