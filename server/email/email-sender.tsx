import React from 'react';
import ReactDOMServer from 'react-dom/server';

import WeeklyDealsEmail from './templates/weekly-newsletter.tsx';

export function renderWeeklyDealsEmail(
  deals: { id: number; title: string; url: string; price: number }[],
) {
  return ReactDOMServer.renderToStaticMarkup(
    <WeeklyDealsEmail deals={deals} />,
  );
}
