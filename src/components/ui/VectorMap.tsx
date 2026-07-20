/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/ban-ts-comment */
'use client';

import React, { useEffect, useRef } from 'react';
import mapsVectorData from '@/data/maps-vector.json';
import 'jsvectormap/dist/jsvectormap.css';

interface VectorMapProps {
  mapId: string;
  color?: string;
  ratio?: '4x3' | '16x9' | '1x1' | '21x9';
  className?: string;
}

export const VectorMap: React.FC<VectorMapProps> = ({
  mapId,
  color = 'primary',
  ratio = '4x3',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rawData = (mapsVectorData as Record<string, any>)[mapId];

  useEffect(() => {
    if (!rawData || !containerRef.current) return;

    let isMounted = true;
    let mapInstance: any = null;

    const initMap = async () => {
      // 1. Import jsvectormap core
      // @ts-ignore
      const { default: jsVectorMap } = await import('jsvectormap');
      if (!isMounted || !containerRef.current) return;

      // 2. Load the specific map definition onto window.jsVectorMap
      const mapName = rawData.map || 'world';
      if (mapName === 'world') {
        // @ts-ignore
        await import('jsvectormap/dist/maps/world.js');
      } else if (mapName === 'world_merc') {
        // @ts-ignore
        await import('jsvectormap/dist/maps/world-merc.js');
      }

      if (!isMounted || !containerRef.current) return;

      // Generate the regions values scale colors (color-mix matching the liquid layout)
      const seriesRegions: any[] = [];
      if (rawData.values) {
        // We compile 10 steps of color mixes to match the original liquid:
        // 'color-mix(in srgb, transparent, var(--tblr-primary) X%)'
        const scaleColors: Record<string, string> = {};
        for (let i = 1; i <= 10; i++) {
          scaleColors[`scale${i}`] = `color-mix(in srgb, transparent, var(--tblr-${color}) ${i * 10}%)`;
        }

        seriesRegions.push({
          attribute: 'fill',
          scale: scaleColors,
          values: rawData.values,
        });
      }

      // Configure jsVectorMap instance
      const options: any = {
        selector: containerRef.current,
        map: mapName,
        backgroundColor: 'transparent',
        regionStyle: {
          initial: {
            fill: 'var(--tblr-bg-surface-secondary)',
            stroke: rawData.filled ? '#fff' : 'var(--tblr-border-color)',
            strokeWidth: rawData.filled ? 1 : 2,
          },
        },
        zoomOnScroll: !!rawData.zoom,
        zoomButtons: !!rawData.zoom,
        series: seriesRegions.length > 0 ? { regions: seriesRegions } : undefined,
        markers: rawData.markers?.map((m: any) => ({
          coords: m.coords,
          name: m.name,
        })),
        markerStyle: {
          initial: {
            r: 4,
            stroke: '#fff',
            opacity: 1,
            strokeWidth: 3,
            strokeOpacity: 0.5,
            fill: `var(--tblr-${color})`,
          },
          hover: {
            fill: `var(--tblr-${color})`,
            stroke: `var(--tblr-${color})`,
          },
        },
        labels: rawData.markers ? {
          markers: {
            render: (marker: any) => marker.name,
          },
        } : undefined,
      };

      if (rawData.lines) {
        options.lines = rawData.lines;
        options.lineStyle = {
          strokeDasharray: '4 4',
          animation: true,
          stroke: 'rgba(98, 105, 118, .75)',
          strokeWidth: 0.5,
        };
      }

      mapInstance = new jsVectorMap(options);
    };

    initMap();

    // Resize listener
    const handleResize = () => {
      if (mapInstance) {
        mapInstance.updateSize();
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      isMounted = false;
      window.removeEventListener('resize', handleResize);
      if (mapInstance && typeof mapInstance.destroy === 'function') {
        mapInstance.destroy();
      }
    };
  }, [mapId, color, rawData]);

  if (!rawData) {
    return <div className="text-danger small p-2">Map {mapId} config not found.</div>;
  }

  return (
    <div className={`ratio ratio-${ratio} ${className}`}>
      <div>
        <div ref={containerRef} className="w-100 h-100" />
      </div>
    </div>
  );
};

export default VectorMap;
