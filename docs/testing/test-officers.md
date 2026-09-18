# Test Officers Setup

This document explains how to create and use test officer accounts for development and testing.

## Overview

The test officers system provides utilities for quickly setting up authenticated test users with various roles and permissions. It includes:

- **Script-based setup**: `scripts/create_test_officer.py` for manual database seeding
- **Utility functions**: `backend/app/test_officers.py` for programmatic account creation
- **Pytest fixtures**: Reusable fixtures in `tests/conftest.py` for automated testing

## Quick Start

### Create a Single Test Officer

```bash
# Create with default credentials
python scripts/create_test_officer.py

# Create with custom email and password
python scripts/create_test_officer.py custom@example.tn mypassword123

# Create all predefined test officers
python scripts/create_test_officer.py --all
```

### Use in Pytest Tests

The `tests/conftest.py` file provides several fixtures for use in tests:

```python
def test_protected_endpoint(authenticated_client):
    """Test as a regular officer."""
    response = authenticated_client.get("/api/members")
    assert response.status_code == 200


def test_admin_endpoint(admin_client):
    """Test as an admin."""
    response = admin_client.get("/api/admin/settings")
    assert response.status_code == 200


def test_public_endpoint(anon_client):
    """Test without authentication."""
    response = anon_client.get("/health")
    assert response.status_code == 200
```

## Available Fixtures

### `test_officer`
Creates a test officer account and returns:
- `user`: SQLAlchemy User object
- `email`: Officer email address
- `password`: Officer password
- `token`: JWT access token

Example:
```python
def test_something(test_officer, db_session):
    assert test_officer["user"].role == "officer"
    assert test_officer["email"] == "test-officer@ieee-essths-fake.tn"
```

### `test_admin`
Creates a test admin account with same structure as `test_officer` but with admin role.

### `authenticated_client`
FastAPI TestClient pre-authenticated as `test_officer`. Use this for testing protected endpoints.

Example:
```python
def test_members_list(authenticated_client):
    response = authenticated_client.get("/members")
    assert response.status_code == 200
```

### `admin_client`
FastAPI TestClient pre-authenticated as `test_admin`.

### `anon_client`
FastAPI TestClient with no authentication. Use for testing public endpoints or authorization failures.

### `db_session`
Raw database session with automatic rollback after each test. Use when you need direct database access.

### `db_override`
Dependency injection override that makes the FastAPI app use the test database session.

## Predefined Test Officers

The `TEST_OFFICERS` list in `backend/app/test_officers.py` defines standard test accounts:

| Email | Role | Position |
|-------|------|----------|
| `admin@ieee-essths-fake.tn` | admin | administrator |
| `editor@ieee-essths-fake.tn` | officer | editor |
| `viewer@ieee-essths-fake.tn` | viewer | viewer |
| `tester@ieee-essths-fake.tn` | officer | tester |

Create all of them at once:

```bash
python scripts/create_test_officer.py --all
```

Or programmatically:

```python
from app.test_officers import create_test_officers
from app.database import SessionLocal

db = SessionLocal()
users = create_test_officers(db)
db.commit()
```

## Programmatic Usage

For custom test setups, use the functions in `backend/app/test_officers.py`:

### `create_test_officer()`

Create or reset a single officer:

```python
from app.test_officers import create_test_officer
from app.database import SessionLocal

db = SessionLocal()
user = create_test_officer(
    db,
    email="custom@example.tn",
    password="securepass123",
    role="officer",
    position="editor"
)
db.commit()
```

### `create_test_officers()`

Create multiple officers:

```python
from app.test_officers import create_test_officers
from app.database import SessionLocal

db = SessionLocal()
users = create_test_officers(
    db,
    officers=[
        {"email": "alice@test.tn", "role": "officer", "position": "editor"},
        {"email": "bob@test.tn", "role": "admin", "position": "administrator"},
    ]
)
db.commit()
```

## Testing Best Practices

1. **Use fixtures for most tests**: Prefer `authenticated_client` or `admin_client` over manual setup.

2. **Test authorization**: Use `anon_client` and different role fixtures to verify access control.

   ```python
   def test_members_requires_auth(anon_client):
       response = anon_client.get("/members")
       assert response.status_code == 401

   def test_members_returns_data(authenticated_client):
       response = authenticated_client.get("/members")
       assert response.status_code == 200
   ```

3. **Isolation**: Each test gets its own database transaction that rolls back, so test data doesn't leak between tests.

4. **Custom credentials**: For testing specific password validation, create a custom fixture based on `test_officer`.

## Password Requirements

All test officer passwords must be:
- Minimum 8 bytes
- Maximum 72 bytes (bcrypt limitation)

The default password `memberinsight-test` meets these requirements.

## Local Development

After running migrations, seed the database with test officers:

```bash
python scripts/create_test_officer.py --all
```

Then log in to the web interface with any of the predefined accounts.
