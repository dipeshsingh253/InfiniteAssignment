import re


PASSWORD_RULES_MESSAGE = (
    "Password must be at least 8 characters long and include at least "
    "one uppercase letter, one lowercase letter, one number, and one symbol."
)

PASSWORD_PATTERN = re.compile(
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$"
)


def validate_password_strength(password: str) -> str:
    if not PASSWORD_PATTERN.match(password):
        raise ValueError(PASSWORD_RULES_MESSAGE)
    return password
