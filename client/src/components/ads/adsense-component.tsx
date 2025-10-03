import React, { useEffect } from 'react';

export const AdsenseComponent = () => {
  useEffect(() => {
    // @ts-expect-error: These are for google
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'block' }}
      data-ad-client="ca-pub-2496450351947502"
      data-ad-slot={1397039230}
      data-ad-format="auto"
      data-full-width-responsive="true"
    ></ins>
  );
};
