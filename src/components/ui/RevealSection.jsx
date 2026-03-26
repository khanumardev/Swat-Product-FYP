import React from 'react';
import { useRevealOnScroll } from '../../hooks/useRevealOnScroll';

/**
 * RevealSection component wraps any content and reveals it as user scrolls to it.
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Section content
 * @param {string} [props.className=''] - Additional CSS classes
 * @param {number} [props.threshold=0.15] - intersection threshold
 */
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
