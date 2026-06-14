import { useEffect, useState } from "react";

interface IntersectionOptions {
  freezeOnceVisible?: boolean;
  rootMargin?: string;
  threshold?: number;
}

export const useIntersectionObserver = <T extends Element>({
  freezeOnceVisible = false,
  rootMargin = "0px",
  threshold = 0,
}: IntersectionOptions = {}) => {
  const [node, setNode] = useState<T | null>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);

  useEffect(() => {
    if (!node || (freezeOnceVisible && isIntersecting)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      { rootMargin, threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [freezeOnceVisible, isIntersecting, node, rootMargin, threshold]);

  return [setNode, isIntersecting] as const;
};
