import { useEffect, useState } from 'react';

export function useAnimatedVisibility(isOpen, durationMs = 150) {
  const [shouldRender, setShouldRender] = useState(Boolean(isOpen));
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      return undefined;
    }

    if (!shouldRender) {
      return undefined;
    }

    setIsClosing(true);
    const timer = setTimeout(() => {
      setShouldRender(false);
      setIsClosing(false);
    }, durationMs);

    return () => clearTimeout(timer);
  }, [isOpen, shouldRender, durationMs]);

  return { shouldRender, isClosing };
}

export function useAnimatedItem(item, durationMs = 150) {
  const [visibleItem, setVisibleItem] = useState(item);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (item) {
      setVisibleItem(item);
      setIsClosing(false);
      return undefined;
    }

    if (!visibleItem) {
      return undefined;
    }

    setIsClosing(true);
    const timer = setTimeout(() => {
      setVisibleItem(null);
      setIsClosing(false);
    }, durationMs);

    return () => clearTimeout(timer);
  }, [item, visibleItem, durationMs]);

  return { visibleItem, isClosing };
}
