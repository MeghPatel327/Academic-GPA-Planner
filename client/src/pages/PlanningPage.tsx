/**
 * Planning Page Component
 * AI-powered grade planning and optimization
 */

import React from 'react';
import { motion } from 'framer-motion';
import type { UserData } from '../types';

interface PlanningPageProps {
  userData?: UserData;
}

export const PlanningPage: React.FC<PlanningPageProps> = ({ userData }) => {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 sm:mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          🎯 Planning
        </h1>
        <p className="text-secondary">AI-powered grade planning</p>
      </motion.div>

      {/* Coming Soon */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-dark rounded-xl p-8 text-center"
      >
        <div className="text-5xl mb-4">🚀</div>
        <h2 className="text-2xl font-bold text-foreground mb-4">
          Planning Features Coming Soon
        </h2>
        <p className="text-secondary mb-6 max-w-md mx-auto">
          Subject grade prediction and SGPA optimization powered by Gemini AI
        </p>
        <div className="text-sm text-secondary">
          Connect AI recommendations with your semester data to receive personalized study plans.
        </div>
      </motion.div>
    </div>
  );
};