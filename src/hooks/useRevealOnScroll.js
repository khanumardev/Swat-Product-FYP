import { useEffect, useRef, useState } from 'react';

export const useRevealOnScroll = (options = { threshold: 0.1, rootMargin: '0px' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        // Once visible, we can stop observing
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

  // We use CSS classes for the animation logic
  const revealClass = `reveal ${isVisible ? 'active' : ''}`;

  return { sectionRef, isVisible, revealClass };
};
