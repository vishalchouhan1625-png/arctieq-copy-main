# Testing Guide for Arciteq Platform

This document provides information about running tests for the Arciteq AI Platform frontend.

## Testing Stack

- **Test Runner**: Vitest
- **Testing Library**: React Testing Library
- **DOM Utilities**: @testing-library/jest-dom
- **User Interactions**: @testing-library/user-event
- **Test Environment**: jsdom

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm test -- --watch
```

### Run tests with UI
```bash
npm run test:ui
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run specific test file
```bash
npm test src/components/ui/button.test.jsx
```

### Run tests matching a pattern
```bash
npm test -- --grep "Button"
```

## Test Structure

### Component Tests
Located in: `src/components/*/`

Example: `src/components/ui/button.test.jsx`

Tests individual component behavior:
- Rendering
- Props handling
- User interactions
- Edge cases

### Integration Tests
Located in: `src/test/integration/`

Example: `src/test/integration/Dashboard.test.jsx`

Tests multiple components working together:
- Page-level functionality
- API integration
- Navigation flows
- State management

### Utility Tests
Located in: `src/test/utils/`

Example: `src/test/utils/helpers.test.js`

Tests utility functions:
- Data formatting
- Calculations
- Transformations

## Writing Tests

### Basic Component Test
```javascript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './button';

describe('Button Component', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
});
```

### Testing User Interactions
```javascript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './button';

describe('Button Interactions', () => {
  it('calls onClick handler when clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<Button onClick={handleClick}>Click me</Button>);

    await user.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledOnce();
  });
});
```

### Testing Async Operations
```javascript
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { DataComponent } from './DataComponent';

describe('Async Data Loading', () => {
  it('loads and displays data', async () => {
    render(<DataComponent />);

    await waitFor(() => {
      expect(screen.getByText('Data loaded')).toBeInTheDocument();
    });
  });
});
```

## Test Coverage

Current test files:
- `src/components/ui/button.test.jsx` - Button component tests
- `src/components/ui/card.test.jsx` - Card component tests
- `src/components/charts/LineChart.test.jsx` - Chart component tests
- `src/test/integration/Dashboard.test.jsx` - Dashboard integration tests
- `src/test/utils/helpers.test.js` - Utility function tests

## Mocking

### Mocking API Calls
```javascript
import { vi } from 'vitest';

global.fetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    json: async () => ({ data: 'mock data' })
  })
);
```

### Mocking React Router
```javascript
import { BrowserRouter } from 'react-router-dom';

render(
  <BrowserRouter>
    <YourComponent />
  </BrowserRouter>
);
```

### Mocking Context
```javascript
import { AuthProvider } from '../contexts/AuthContext';

const mockAuthContext = {
  user: { id: 1, email: 'test@example.com' },
  isAuthenticated: true
};

render(
  <AuthContext.Provider value={mockAuthContext}>
    <YourComponent />
  </AuthContext.Provider>
);
```

## Best Practices

1. **Test behavior, not implementation** - Test what the user sees and does
2. **Use semantic queries** - Prefer `getByRole`, `getByLabelText`, `getByText`
3. **Avoid testing implementation details** - Don't test internal state or methods
4. **Keep tests simple** - One assertion per test when possible
5. **Use descriptive test names** - Test names should describe the behavior
6. **Clean up after tests** - Use cleanup utilities from Testing Library
7. **Mock external dependencies** - Mock API calls, external libraries
8. **Test edge cases** - Empty states, error states, loading states
9. **Use async utilities** - `waitFor`, `findBy*` for async operations
10. **Maintain test coverage** - Aim for >80% coverage on critical paths

## Continuous Integration

Tests should run:
- Before commits (pre-commit hook)
- On pull requests
- On main branch pushes
- Nightly builds

## Debugging Tests

### Run tests in debug mode
```bash
node --inspect-brk node_modules/.bin/vitest --run
```

### View test output with more detail
```bash
npm test -- --reporter=verbose
```

### Debug specific test
```bash
npm test -- --grep "specific test name" --reporter=verbose
```

## Common Issues

### Tests timing out
- Increase timeout: `it('test name', { timeout: 10000 }, async () => { ... })`
- Check for unresolved promises
- Ensure all async operations are awaited

### Can't find element
- Use `screen.debug()` to see current DOM
- Check if element is rendered conditionally
- Ensure proper async handling with `waitFor` or `findBy*`

### React warnings in tests
- Wrap state updates in `act()`
- Mock all async operations properly
- Clean up side effects in tests

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Library Queries](https://testing-library.com/docs/queries/about)
- [Common Testing Patterns](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
