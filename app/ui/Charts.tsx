'use client';

import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
  Title,
  type ChartOptions,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Filler,
  Title
);

ChartJS.defaults.font.size = 11;                 // ejes/leyendas
ChartJS.defaults.plugins.legend.labels.boxWidth = 10;
ChartJS.defaults.plugins.legend.labels.usePointStyle = true;


/* ========= PALETA ========= */
const BLUE = {
  300: '#8ec6ff',
  400: '#5ab0ff',
  500: '#2b9aff',
  600: '#147be6', // sidebar
  700: '#0d61b8',
  800: '#0a4a8a',
  900: '#083a6d',
};
const TANGERINE = { 500: '#f97316', 600: '#ea580c' };
const SLATE = { 400: '#94a3b8', 500: '#64748b' };

/* ========= HELPERS ========= */
const doughnutBaseOpts: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,      // usamos altura fija del contenedor
  cutout: '62%',                   // grosor uniforme del anillo
  plugins: {
    legend: {
      position: 'bottom',
      labels: { usePointStyle: true, boxWidth: 10 },
    },
    title: { display: false },
  },
  layout: { padding: 4 },
};

const lineBaseOpts: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, title: { display: false } },
  scales: {
    x: { grid: { display: false } },
    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,.06)' } },
  },
};

const barVerticalBaseOpts: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'x', // barras verticales
  plugins: { legend: { display: false } },
  scales: {
    x: {
      ticks: { maxRotation: 45, minRotation: 45, autoSkip: false },
      grid: { display: false },
    },
    y: {
      beginAtZero: true,
      grid: { color: 'rgba(0,0,0,.06)' },
    },
  },
};

/* ========= CHARTS ========= */

// Línea — Tendencia diaria
export function TrendChart({
  labels,
  data,
  className = 'h-64 md:h-72',
}: {
  labels: string[];
  data: number[];
  className?: string;
}) {
  const ds = {
    labels,
    datasets: [
      {
        label: 'Leads / día',
        data,
        borderColor: BLUE[600],
        backgroundColor: 'rgba(20,123,230,0.15)',
        borderWidth: 3,
        pointRadius: 0,
        tension: 0.35,
        fill: true,
      },
    ],
  };
  return (
    <div className={className}>
      <Line data={ds} options={lineBaseOpts} />
    </div>
  );
}

// Barras — Top provincias (vertical)
export function ProvincesChart({
  labels,
  values,
  className = 'h-64 md:h-72',
}: {
  labels: string[];
  values: number[];
  className?: string;
}) {
  const blues = [BLUE[300], BLUE[400], BLUE[500], BLUE[600], BLUE[700], BLUE[800], BLUE[900]];
  const ds = {
    labels,
    datasets: [
      {
        label: 'Leads',
        data: values,
        backgroundColor: labels.map((_, i) => blues[i % blues.length]),
        borderRadius: 8,
        maxBarThickness: 36,
      },
    ],
  };
  return (
    <div className={className}>
      <Bar data={ds} options={barVerticalBaseOpts} />
    </div>
  );
}

// Doughnut — Contactado
export function ContactChart({
  labels,
  values,
  className = 'h-64 md:h-72', // MISMA ALTURA en todas las tortas
}: {
  labels: string[];
  values: number[];
  className?: string;
}) {
  const ds = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: [BLUE[600], SLATE[400], TANGERINE[500]],
        hoverBackgroundColor: [BLUE[700], SLATE[500], TANGERINE[600]],
        borderWidth: 0,
      },
    ],
  };
  return (
    <div className={className}>
      <Doughnut data={ds} options={doughnutBaseOpts} />
    </div>
  );
}

// Doughnut — Interés
export function InterestChart({
  labels,
  values,
  className = 'h-64 md:h-72',
}: {
  labels: string[];
  values: number[];
  className?: string;
}) {
  const colors = [TANGERINE[500], BLUE[500], BLUE[700], BLUE[300], BLUE[900]];
  const ds = {
    labels,
    datasets: [
      { data: values, backgroundColor: colors, hoverBackgroundColor: colors.map(c => c) },
    ],
  };
  return (
    <div className={className}>
      <Doughnut data={ds} options={doughnutBaseOpts} />
    </div>
  );
}

// Doughnut — Lugar físico
export function PlaceChart({
  labels,
  values,
  className = 'h-64 md:h-72',
}: {
  labels: string[];
  values: number[];
  className?: string;
}) {
  const colors = [BLUE[500], TANGERINE[500], BLUE[700], BLUE[300], BLUE[900]];
  const ds = {
    labels,
    datasets: [
      { data: values, backgroundColor: colors, hoverBackgroundColor: colors.map(c => c) },
    ],
  };
  return (
    <div className={className}>
      <Doughnut data={ds} options={doughnutBaseOpts} />
    </div>
  );
}

// Barras — Capital en rangos
export function CapitalChart({
  labels,
  values,
  className = 'h-64 md:h-72',
}: {
  labels: string[];
  values: number[];
  className?: string;
}) {
  const ds = {
    labels,
    datasets: [
      {
        label: 'Leads',
        data: values,
        backgroundColor: [BLUE[300], BLUE[500], BLUE[700], TANGERINE[500], BLUE[900]],
        borderRadius: 8,
        maxBarThickness: 38,
      },
    ],
  };
  return (
    <div className={className}>
      <Bar data={ds} options={barVerticalBaseOpts} />
    </div>
  );
}
