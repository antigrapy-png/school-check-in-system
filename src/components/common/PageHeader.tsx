import React from 'react';

interface PageHeaderProps {
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, icon, action }) => (
  <div className="flex items-center justify-between flex-wrap gap-2">
    <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
      {icon} {title}
    </h2>
    {action}
  </div>
);

export default PageHeader;
