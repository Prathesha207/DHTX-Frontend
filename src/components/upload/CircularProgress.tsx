import React from 'react';
import { motion } from 'framer-motion';

interface CircularProgressProps {
  progress: number;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({ progress }) => {
  const radius = 40;
  const strokeWidth = 6;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="position-relative d-flex align-items-center justify-content-center" style={{ width: 100, height: 100 }}>
      <svg height="100" width="100">
        <circle
          stroke="rgba(0,0,0,0.1)"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={normalizedRadius}
          cx="50"
          cy="50"
        />
        <motion.circle
          stroke="var(--tblr-primary)"
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference + ' ' + circumference}
          strokeLinecap="round"
          r={normalizedRadius}
          cx="50"
          cy="50"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="position-absolute h3 font-weight-bold m-0" style={{ color: 'var(--tblr-primary)' }}>
        {Math.round(progress)}%
      </div>
    </div>
  );
};

export default CircularProgress;
