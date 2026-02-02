# Test Migration to Bun

This document describes the migration from Jest to Bun's built-in test runner.

## Changes Made

### 1. Test Files Updated

All test files have been migrated to use Bun's test APIs:

- `src/app.controller.spec.ts` - AppController unit tests
- `src/auth/auth.service.spec.ts` - AuthService unit tests
- `src/users/users.service.spec.ts` - UsersService unit tests
- `test/app.e2e-spec.ts` - Application e2e tests
- `test/redis.e2e-spec.ts` - Redis caching e2e tests

**Key Changes:**
- Replaced `jest.fn()` with `mock()` from `bun:test`
- Replaced `jest.mock()` with `mock.module()` from `bun:test`
- Added explicit imports: `import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll, mock } from 'bun:test'`
- Updated e2e tests to properly close the app in `afterEach`

### 2. Package.json Updates

**Scripts changed:**
```json
{
  "test": "bun test",
  "test:watch": "bun test --watch",
  "test:cov": "bun test --coverage",
  "test:e2e": "bun test test/"
}
```

**Dependencies removed:**
- `@types/jest`
- `jest`
- `ts-jest`
- `source-map-support`
- `ts-node`
- `tsconfig-paths`

**Dependencies added:**
- `@types/bun` - TypeScript types for Bun

### 3. Configuration Files

**Removed:**
- `test/jest-e2e.json` - No longer needed, Bun auto-detects TypeScript

**Added:**
- `bunfig.toml` - Bun test configuration (optional, sets test timeout and root directory)

**Jest config removed from package.json** - Bun doesn't require extensive configuration for basic TypeScript test support.

## Running Tests

### Install Dependencies

First, make sure you have Bun installed:

```bash
curl -fsSL https://bun.sh/install | bash
```

Then install project dependencies:

```bash
cd server
bun install
```

### Run Tests

```bash
# Run all tests (unit + e2e)
bun test

# Run tests in watch mode
bun test --watch

# Run only e2e tests
bun test ./test/

# Run only unit tests
bun test ./src/

# Run a specific test file
bun test ./src/auth/auth.service.spec.ts

# Run tests with coverage
bun test --coverage
```

## Bun Test Features

Bun's test runner is designed to be Jest-compatible while being much faster:

### Supported APIs

- `describe()`, `it()`, `test()` - Test organization
- `expect()` - Assertions (Jest-compatible)
- `beforeEach()`, `afterEach()` - Test hooks
- `beforeAll()`, `afterAll()` - Suite hooks
- `mock()` - Mock functions
- `mock.module()` - Module mocking

### Performance Benefits

- **Faster startup**: No transpilation needed, Bun natively supports TypeScript
- **Faster execution**: Tests run in parallel by default
- **Built-in coverage**: No need for separate coverage tooling
- **Watch mode**: Extremely fast file watching and re-running

### Mock Examples

#### Mocking functions:
```typescript
import { mock } from 'bun:test';

const mockFn = mock();
mockFn.mockReturnValue('value');
mockFn.mockResolvedValue('async value');
```

#### Mocking modules:
```typescript
import { mock } from 'bun:test';

mock.module('bcryptjs', () => ({
  compare: mock(),
  hash: mock(),
}));
```

## Differences from Jest

### What Works the Same

- All assertion matchers (`toBe`, `toEqual`, `toHaveBeenCalled`, etc.)
- Test structure and organization
- Mock function APIs (`mockReturnValue`, `mockResolvedValue`, etc.)
- Supertest for e2e HTTP testing

### What's Different

1. **Import statements required**: Must import test functions from `bun:test`
   ```typescript
   import { describe, it, expect, beforeEach, mock } from 'bun:test';
   ```

2. **Mock creation**: Use `mock()` instead of `jest.fn()`
   ```typescript
   // Jest
   const fn = jest.fn();

   // Bun
   const fn = mock();
   ```

3. **Module mocking**: Use `mock.module()` instead of `jest.mock()`
   ```typescript
   // Jest
   jest.mock('module-name');

   // Bun
   mock.module('module-name', () => ({ ... }));
   ```

4. **No setup files needed**: Bun automatically loads TypeScript, no need for ts-jest

## Troubleshooting

### Tests not finding modules

Make sure your `tsconfig.json` has the correct paths configuration. Bun respects TypeScript path mappings.

### Mocks not working

Ensure you're calling `mock.module()` at the top level of your test file, before any imports of the module you're mocking.

### E2E tests failing

Make sure:
1. Postgres is running (via Docker Compose or locally)
2. Redis is running (via Docker Compose or locally)
3. Environment variables are set correctly

### Coverage not generating

Run with explicit coverage flag:
```bash
bun test --coverage
```

Coverage reports will be in the `coverage/` directory.

## Migration Checklist

- [x] Update all test files to use Bun test APIs
- [x] Update package.json scripts
- [x] Remove Jest dependencies
- [x] Add `@types/bun` dependency
- [x] Create `bunfig.toml` configuration
- [x] Remove `jest-e2e.json`
- [x] Update CLAUDE.md documentation
- [ ] Run `bun install` to install dependencies
- [ ] Verify all tests pass with `bun test`
- [ ] Check coverage with `bun test --coverage`

## Further Reading

- [Bun Test Documentation](https://bun.sh/docs/cli/test)
- [Bun Test API Reference](https://bun.sh/docs/test/writing)
- [Bun Mocking Guide](https://bun.sh/docs/test/mocks)
