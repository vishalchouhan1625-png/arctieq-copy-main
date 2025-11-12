import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

/**
 * Reusable Line Chart Component
 *
 * @param {Object} props
 * @param {Array} props.labels - X-axis labels
 * @param {Array} props.datasets - Array of dataset objects with {label, data, borderColor, backgroundColor, fill}
 * @param {String} props.title - Chart title
 * @param {Boolean} props.showLegend - Show/hide legend (default: true)
 * @param {String} props.height - Chart height (default: '300px')
 * @param {Boolean} props.fill - Fill area under line (default: false)
 * @param {Boolean} props.smooth - Smooth line (default: true)
 */
const LineChart = ({
  labels = [],
  datasets = [],
  title = '',
  showLegend = true,
  height = '300px',
  fill = false,
  smooth = true,
  yAxisLabel = '',
  xAxisLabel = ''
}) => {
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
        labels: {
          color: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
          font: {
            size: 12
          }
        }
      },
      title: {
        display: !!title,
        text: title,
        color: document.documentElement.classList.contains('dark') ? '#f3f4f6' : '#1f2937',
        font: {
          size: 16,
          weight: 'bold'
        }
      },
      tooltip: {
        backgroundColor: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
        titleColor: document.documentElement.classList.contains('dark') ? '#f3f4f6' : '#1f2937',
        bodyColor: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
        borderColor: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb',
        borderWidth: 1
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: !!yAxisLabel,
          text: yAxisLabel,
          color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280'
        },
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280'
        }
      },
      x: {
        title: {
          display: !!xAxisLabel,
          text: xAxisLabel,
          color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280'
        },
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280'
        }
      }
    },
    interaction: {
      mode: 'index',
      intersect: false
    },
    elements: {
      line: {
        tension: smooth ? 0.4 : 0
      }
    }
  };

  const chartData = {
    labels,
    datasets: datasets.map(dataset => ({
      label: dataset.label,
      data: dataset.data,
      borderColor: dataset.borderColor || '#3b82f6',
      backgroundColor: dataset.backgroundColor || 'rgba(59, 130, 246, 0.1)',
      fill: dataset.fill !== undefined ? dataset.fill : fill,
      borderWidth: 2,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointBackgroundColor: dataset.borderColor || '#3b82f6',
      pointBorderColor: '#ffffff',
      pointBorderWidth: 2
    }))
  };

  return (
    <div style={{ height }}>
      <Line options={options} data={chartData} />
    </div>
  );
};

export default LineChart;
