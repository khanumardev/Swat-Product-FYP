import { useEffect, useRef, useState } from 'react';

export const useRevealOnScroll = (options = { threshold: 0.1, rootMargin: '0px' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        
        observer.unobserve(entry.target);
      }
    }, options);

    const currentRef = sectionRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [options]);

  
  const revealClass = `reveal ${isVisible ? 'active' : ''}`;

  return { sectionRef, isVisible, revealClass };
};
