import React from 'react';

export const Section = ({ title, children, className = "" }) => {
  return (
    <section className={`section-container ${className}`}>
      {title && <h2 className="section-title">{title}</h2>}
      <div className="section-content">
        {children}
      </div>
    </section>
  );
};