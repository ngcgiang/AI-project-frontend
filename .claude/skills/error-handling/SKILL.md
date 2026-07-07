---
name: python-error-handling
description: Python error handling patterns including input validation, exception hierarchies, exception groups, and partial failure handling. Use when implementing validation logic, designing exception strategies, handling batch processing failures, or building robust APIs.
---

# Python Error Handling

Build robust Python applications with proper input validation, meaningful exceptions, and graceful failure handling.

## When to Use This Skill

- Validating user input and API parameters
- Designing exception hierarchies for applications
- Handling partial failures in batch or concurrent operations
- Converting external data to domain types
- Building user-friendly error messages

## Core Concepts

1. **Fail fast** — Validate inputs early, before expensive operations.
2. **Meaningful exceptions** — Use appropriate exception types; messages explain what failed, why, and how to fix it.
3. **Partial failures** — In batch operations, don't let one failure abort everything.
4. **Preserve context** — Chain exceptions (`raise ... from e`) to keep the full error trail.

## Fundamental Patterns

### Pattern 1: Early Input Validation

Validate all inputs at API boundaries before any processing begins.

```python
def process_order(order_id: str, quantity: int, discount_percent: float) -> OrderResult:
    if not order_id:
        raise ValueError("'order_id' is required")
    if quantity <= 0:
        raise ValueError(f"'quantity' must be positive, got {quantity}")
    if not 0 <= discount_percent <= 100:
        raise ValueError(f"'discount_percent' must be 0-100, got {discount_percent}")

    return _process_validated_order(order_id, quantity, discount_percent)
```

### Pattern 2: Convert to Domain Types Early

Parse strings and external data into typed domain objects at system boundaries. When replacing an exception with a clearer one, use `from None` to suppress the noisy implicit chain (`During handling of the above exception...`); use `from e` when the original adds debugging value.

```python
from enum import Enum

class OutputFormat(Enum):
    JSON = "json"
    CSV = "csv"
    PARQUET = "parquet"

def parse_output_format(value: str) -> OutputFormat:
    """Parse string to OutputFormat enum.

    Raises:
        ValueError: If format is not recognized.
    """
    try:
        return OutputFormat(value.lower())
    except ValueError:
        valid_formats = ", ".join(f.value for f in OutputFormat)
        raise ValueError(
            f"Invalid format '{value}'. Valid options: {valid_formats}"
        ) from None  # original ValueError adds no information

# Usage at API boundary
def export_data(data: list[dict], format_str: str) -> bytes:
    output_format = parse_output_format(format_str)  # Fail fast
    ...
```

### Pattern 3: Pydantic for Complex Validation

Use Pydantic models for structured input validation with automatic error messages. Prefer built-in types (`EmailStr`, constrained fields) over hand-rolled validators.

```python
from pydantic import BaseModel, EmailStr, Field, ValidationError, field_validator

class CreateUserInput(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=100)
    age: int = Field(ge=0, le=150)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, v: str) -> str:
        return v.strip().title()

try:
    user_input = CreateUserInput(email="user@example.com", name="john doe", age=25)
except ValidationError as e:
    print(e.errors())  # structured, per-field error details
```

### Pattern 4: Map Errors to Standard Exceptions

Use Python's built-in exception types appropriately, adding context as needed.

| Failure Type | Exception |
|--------------|-----------|
| Invalid input | `ValueError` |
| Wrong type | `TypeError` |
| Missing item | `KeyError` |
| Operational failure | `RuntimeError` |
| Timeout | `TimeoutError` |
| File not found | `FileNotFoundError` |
| Permission denied | `PermissionError` |

```python
# Good: Specific exception with context
raise ValueError(f"'page_size' must be 1-100, got {page_size}")

# Avoid: Generic exception, no context
raise Exception("Invalid parameter")
```

## Advanced Patterns

### Pattern 5: Custom Exceptions with Context

Create domain-specific exceptions that carry structured information.

```python
class ApiError(Exception):
    """Base exception for API errors."""

    def __init__(self, message: str, status_code: int, response_body: str | None = None) -> None:
        self.status_code = status_code
        self.response_body = response_body
        super().__init__(message)

class RateLimitError(ApiError):
    """Raised when rate limit is exceeded."""

    def __init__(self, retry_after: int) -> None:
        self.retry_after = retry_after
        super().__init__(f"Rate limit exceeded. Retry after {retry_after}s", status_code=429)

def handle_response(response: Response) -> dict:
    match response.status_code:
        case 200:
            return response.json()
        case 401:
            raise ApiError("Invalid credentials", 401)
        case 404:
            raise ApiError(f"Resource not found: {response.url}", 404)
        case 429:
            retry_after = int(response.headers.get("Retry-After", 60))
            raise RateLimitError(retry_after)
        case code if 400 <= code < 500:
            raise ApiError(f"Client error: {response.text}", code)
        case code:
            raise ApiError(f"Server error: {response.text}", code)
```

### Pattern 6: Exception Chaining

Preserve the original exception when translating low-level errors into domain errors.

```python
import httpx

class ServiceError(Exception):
    """High-level service operation failed."""

def upload_file(path: str) -> str:
    try:
        with open(path, "rb") as f:
            response = httpx.post("https://upload.example.com", files={"file": f})
            response.raise_for_status()
            return response.json()["url"]
    except FileNotFoundError as e:
        raise ServiceError(f"Upload failed: file not found at '{path}'") from e
    except httpx.HTTPStatusError as e:
        raise ServiceError(f"Upload failed: server returned {e.response.status_code}") from e
    except httpx.RequestError as e:
        raise ServiceError("Upload failed: network error") from e
```

### Pattern 7: Batch Processing with Partial Failures

Never let one bad item abort an entire batch. Track results per item.

Catch the narrowest exception type that covers expected per-item failures. A bare `except Exception` also swallows programming errors (`TypeError`, `AttributeError`) — if you must use it, log each failure so bugs stay visible.

```python
from dataclasses import dataclass

@dataclass
class BatchResult[T]:
    succeeded: dict[int, T]  # index -> result
    failed: dict[int, Exception]  # index -> error

    @property
    def failure_count(self) -> int:
        return len(self.failed)

    @property
    def all_succeeded(self) -> bool:
        return not self.failed

def process_batch(items: list[Item]) -> BatchResult[ProcessedItem]:
    succeeded: dict[int, ProcessedItem] = {}
    failed: dict[int, Exception] = {}

    for idx, item in enumerate(items):
        try:
            succeeded[idx] = process_single_item(item)
        except (ValidationError, ServiceError) as e:  # expected per-item failures
            logger.warning(f"Item {item.id} failed: {e}")
            failed[idx] = e

    return BatchResult(succeeded=succeeded, failed=failed)

# Caller handles partial results
result = process_batch(items)
if not result.all_succeeded:
    logger.warning(
        f"Batch completed with {result.failure_count} failures",
        failed_indices=list(result.failed.keys()),
    )
```

### Pattern 8: Exception Groups (Python 3.11+)

When multiple failures happen together — concurrent tasks, or a batch where the caller should see every error at once — raise an `ExceptionGroup` instead of just the first error. Handle groups with `except*`, which matches by exception type across the whole group.

```python
def validate_config(config: dict) -> None:
    """Collect all validation errors, then raise them together."""
    errors: list[Exception] = []
    if "host" not in config:
        errors.append(ValueError("'host' is required"))
    if not isinstance(config.get("port", 0), int):
        errors.append(TypeError(f"'port' must be int, got {type(config['port']).__name__}"))
    if errors:
        raise ExceptionGroup("Invalid config", errors)

# Handle by type with except* — each block sees a sub-group of matching errors
try:
    validate_config(config)
except* ValueError as eg:
    for e in eg.exceptions:
        logger.error(f"Value error: {e}")
except* TypeError as eg:
    for e in eg.exceptions:
        logger.error(f"Type error: {e}")
```

`asyncio.TaskGroup` raises `ExceptionGroup` natively when concurrent tasks fail:

```python
async def fetch_all(urls: list[str]) -> None:
    try:
        async with asyncio.TaskGroup() as tg:
            for url in urls:
                tg.create_task(fetch(url))
    except* httpx.HTTPError as eg:
        logger.error(f"{len(eg.exceptions)} requests failed")
```

## Best Practices Summary

1. **Validate early** — Check inputs before expensive operations
2. **Use specific exceptions** — `ValueError`, `TypeError`, not generic `Exception`
3. **Include context** — Messages should explain what, why, and how to fix
4. **Convert types at boundaries** — Parse strings to enums/domain types early
5. **Chain deliberately** — `raise ... from e` to preserve context, `from None` to replace noise
6. **Handle partial failures** — Don't abort batches on single item errors; catch narrow exception types
7. **Group related failures** — Use `ExceptionGroup`/`except*` for concurrent or multi-error reporting
8. **Document failure modes** — Docstrings should list possible exceptions
9. **Log with context** — Include IDs, counts, and other debugging info
10. **Test error paths** — Verify exceptions are raised correctly
