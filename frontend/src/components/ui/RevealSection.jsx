import React from 'react';
import { useRevealOnScroll } from '../../hooks/useRevealOnScroll';

const RevealSection = ({ children, className = '', threshold = 0.15 }) => {
  const { sectionRef, revealClass } = useRevealOnScroll({
    threshold,
    rootMargin: '0px'
  });

  return (
    <div
      ref={sectionRef}
      className={`${revealClass} ${className}`}
    >
      {children}
    </div>
  );
};

export default RevealSection;
