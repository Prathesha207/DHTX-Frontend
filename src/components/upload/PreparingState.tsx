import React from 'react';
import { motion } from 'framer-motion';

export const PreparingState: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="d-flex flex-column align-items-center justify-content-center py-5"
      style={{ flex: 1 }}
    >
      <div className="mb-4">
        <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
      <h3 className="mb-2" style={{ fontWeight: 600 }}>Preparing Models...</h3>
      <p className="text-secondary text-center">
        Loading YOLO, Pose, and Sequence models into memory. Inference will begin shortly.
      </p>
    </motion.div>
  );
};

export default PreparingState;
