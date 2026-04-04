import React from 'react';
import { TrendingUp } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: string;
  gradient?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, change, gradient = 'gradient-admin' }) => (
  <div className="stat-card animate-slide-up">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <p className="text-3xl font-bold text-foreground mt-2">{value}</p>
        {change && (
          <p className="text-sm text-guru mt-1 flex items-center gap-1">
            <TrendingUp className="w-4 h-4" /> {change}
          </p>
        )}
      </div>
      <div className={`w-12 h-12 rounded-2xl ${gradient} flex items-center justify-center`}>
        {React.cloneElement(icon as React.ReactElement, { className: 'w-6 h-6 text-primary-foreground' })}
      </div>
    </div>
  </div>
);

export default StatCard;
