import React from 'react';

export const Header = ({ title, subtitle, children }) => {
  return (
    <header className="hero-header">
      <div className="hero-content">
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {children}
      </div>
    </header>
  );
};