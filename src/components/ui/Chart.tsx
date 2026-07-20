/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useRef } from 'react';
import chartsData from '@/data/charts.json';
import { useTheme } from '@/context/ThemeContext';

interface ChartProps {
  chartId: string;
  height?: number | string;
  size?: 'sm' | 'md' | 'lg';
  legend?: boolean;
  className?: string;
}

export const Chart: React.FC<ChartProps> = ({
  chartId,
  height,
  size,
  legend = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();

  // Retrieve chart config from charts.json
  const rawData = (chartsData as Record<string, any>)[chartId];

  useEffect(() => {
    if (!rawData || !containerRef.current) return;

    let isMounted = true;
    let chartInstance: any = null;

    // Dynamically import ApexCharts on client side
    import('apexcharts').then(({ default: ApexCharts }) => {
      if (!isMounted || !containerRef.current) return;

      const chartType = rawData.type || 'bar';
      
      // Determine height
      let resolvedHeight = height 
        ? typeof height === 'number' ? height * 16 : height 
        : rawData.height ? rawData.height * 16 : 160;

      if (size === 'sm') {
        resolvedHeight = 40;
      } else if (size === 'lg') {
        resolvedHeight = 240;
      }

      // Map color strings like "primary", "green" to CSS variables
      const colors = rawData.series?.map((s: any) => {
        const c = s.color || rawData.color || 'primary';
        return `var(--tblr-${c})`;
      }) || ['var(--tblr-primary)'];

      // Setup apex options
      const options: any = {
        theme: {
          mode: theme,
        },
        chart: {
          type: chartType,
          fontFamily: 'inherit',
          height: resolvedHeight,
          background: 'transparent',
          foreColor: 'var(--tblr-body-color)',
          sparkline: {
            enabled: !!rawData.sparkline,
          },
          parentHeightOffset: 0,
          toolbar: {
            show: !!rawData.toolbar,
          },
          animations: {
            enabled: rawData.animations !== false,
          },
          stacked: !!rawData.stacked,
        },
        colors: colors,
        series: chartType === 'pie' || chartType === 'donut' || chartType === 'radialBar'
          ? rawData.series?.map((s: any) => s.data) || []
          : rawData.series?.map((s: any) => ({
              name: s.name,
              data: s.data,
            })) || [],
        labels: chartType === 'pie' || chartType === 'donut' || chartType === 'radialBar'
          ? rawData.series?.map((s: any) => s.name || '') || []
          : undefined,
        stroke: {
          width: rawData['stroke-width'] || (chartType === 'line' || chartType === 'area' ? 2 : 0),
          dashArray: rawData['stroke-dash'] || 0,
          lineCap: 'round',
          curve: rawData['stroke-curve'] || 'smooth',
        },
        fill: {
          opacity: chartType === 'area' ? 0.16 : 1,
          type: 'solid',
        },
        tooltip: {
          theme: 'dark',
          enabled: !rawData['hide-tooltip'],
        },
        grid: {
          show: !rawData.sparkline && !rawData['hide-grid'],
          borderColor: 'var(--tblr-border-color)',
          strokeDashArray: 4,
          xaxis: {
            lines: {
              show: !!rawData['show-x'],
            },
          },
          padding: rawData.sparkline ? {
            top: 0,
            right: 0,
            left: 0,
            bottom: 0,
          } : {
            top: -20,
            right: 0,
            left: -4,
            bottom: -4,
          },
        },
        legend: {
          show: legend || !!rawData.legend,
          position: 'bottom',
          offsetY: 12,
          markers: {
            width: 10,
            height: 10,
            radius: 100,
          },
          itemMargin: {
            horizontal: 8,
            vertical: 8,
          },
        },
        plotOptions: {
          bar: {
            horizontal: !!rawData.horizontal,
            columnWidth: '50%',
            barHeight: '50%',
          },
          radialBar: {
            startAngle: -120,
            endAngle: 120,
            hollow: {
              margin: 16,
              size: '50%',
            },
            dataLabels: {
              show: true,
              value: {
                offsetY: -8,
                fontSize: '24px',
              },
            },
          },
        },
      };

      // Add categories
      if (rawData.categories) {
        options.xaxis = {
          categories: rawData.categories,
          labels: {
            padding: 0,
          },
          tooltip: {
            enabled: false,
          },
          axisBorder: {
            show: false,
          },
          axisTicks: {
            show: false,
          },
        };
      } else if (rawData.datetime) {
        // Generate daily date labels if datetime flag is active
        const startDate = rawData['start-date'] ? new Date(rawData['start-date']) : new Date('2020-06-20');
        const daysCount = rawData.series?.[0]?.data?.length || 0;
        const labels: string[] = [];

        for (let i = 0; i < daysCount; i++) {
          const date = new Date(startDate);
          date.setDate(startDate.getDate() + i);
          labels.push(date.toISOString().split('T')[0]);
        }

        options.labels = labels;
        options.xaxis = {
          type: 'datetime',
          labels: {
            padding: 0,
          },
          tooltip: {
            enabled: false,
          },
          axisBorder: {
            show: false,
          },
          axisTicks: {
            show: false,
          },
        };
      }

      // Add custom y-axis logic
      if (chartType !== 'pie' && chartType !== 'donut' && chartType !== 'radialBar') {
        options.yaxis = {
          labels: {
            padding: 4,
          },
          max: rawData['y-max'],
        };
        if (rawData['y-title']) {
          options.yaxis.title = {
            text: rawData['y-title'],
          };
        }
      }

      chartInstance = new ApexCharts(containerRef.current, options);
      chartInstance.render();
    });

    return () => {
      isMounted = false;
      if (chartInstance) {
        chartInstance.destroy();
      }
    };
  }, [chartId, height, size, legend, rawData, theme]);

  if (!rawData) {
    return <div className="text-danger small p-2">Chart {chartId} config not found.</div>;
  }

  const wrapperClasses = `position-relative ${size === 'sm' ? 'chart-sm' : ''} ${size === 'lg' ? 'chart-lg' : ''} ${className}`;

  return (
    <div 
      ref={containerRef} 
      className={wrapperClasses} 
    />
  );
};

export default Chart;
