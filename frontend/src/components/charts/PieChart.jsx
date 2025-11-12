import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

/**
 * Reusable Pie Chart Component
 *
 * @param {Object} props
 * @param {Array} props.labels - Slice labels
 * @param {Array} props.data - Data values
 * @param {Array} props.colors - Background colors (optional)
 * @param {String} props.title - Chart title
 * @param {Boolean} props.showLegend - Show/hide legend (default: true)
 * @param {String} props.height - Chart height (default: '300px')
 */
const PieChart = ({
  labels = [],
  data = [],
  colors = [],
  title = '',
  showLegend = true,
  height = '300px'
}) => {
  const defaultColors = [
    '#3b82f6', // blue
    '#10b981', // green
    '#f59e0b', // amber
    '#ef4444', // red
    '#8b5cf6', // violet
    '#ec4899', // pink
    '#06b6d4', // cyan
    '#f97316'  // orange
  ];

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: showLegend,
        position: 'right',
        labels: {
          color: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
          font: {
            size: 12
          },
          padding: 15,
          usePointStyle: true,
          pointStyle: 'circle'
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
        borderWidth: 1,
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} (${percentage}%)`;
          }
        }
      }
    }
  };

  const chartData = {
    labels,
    datasets: [{
      data,
      backgroundColor: colors.length > 0 ? colors : defaultColors.slice(0, labels.length),
      borderColor: document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff',
      borderWidth: 2,
      hoverOffset: 4
    }]
  };

  return (
    <div style={{ height }}>
      <Pie options={options} data={chartData} />
    </div>
  );
};

export default PieChart;
