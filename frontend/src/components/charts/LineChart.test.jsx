import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import LineChart from './LineChart';

describe('LineChart Component', () => {
  const mockData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
    datasets: [
      {
        label: 'Test Data',
        data: [10, 20, 30, 40, 50],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)'
      }
    ]
  };

  it('renders without crashing', () => {
    const { container } = render(
      <LineChart
        labels={mockData.labels}
        datasets={mockData.datasets}
      />
    );
    expect(container).toBeInTheDocument();
  });

  it('renders with title', () => {
    const { container } = render(
      <LineChart
        labels={mockData.labels}
        datasets={mockData.datasets}
        title="Test Chart Title"
      />
    );
    expect(container).toBeInTheDocument();
  });

  it('renders with custom height', () => {
    const { container } = render(
      <LineChart
        labels={mockData.labels}
        datasets={mockData.datasets}
        height="400px"
      />
    );
    const chartDiv = container.firstChild;
    expect(chartDiv).toHaveStyle({ height: '400px' });
  });

  it('renders with smooth lines', () => {
    const { container } = render(
      <LineChart
        labels={mockData.labels}
        datasets={mockData.datasets}
        smooth={true}
      />
    );
    expect(container).toBeInTheDocument();
  });

  it('renders with fill enabled', () => {
    const { container } = render(
      <LineChart
        labels={mockData.labels}
        datasets={mockData.datasets}
        fill={true}
      />
    );
    expect(container).toBeInTheDocument();
  });

  it('renders with axis labels', () => {
    const { container } = render(
      <LineChart
        labels={mockData.labels}
        datasets={mockData.datasets}
        yAxisLabel="Values"
        xAxisLabel="Months"
      />
    );
    expect(container).toBeInTheDocument();
  });
});
