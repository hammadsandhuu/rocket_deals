import React from 'react';

type deal = {
  id: number;
  title: string;
  url: string;
  price: number;
};

type Props = {
  deals: deal[];
};

export default function WeeklyDealsEmail({ deals }: Props) {
  return (
    <html>
      <body style={{ fontFamily: 'Arial, sans-serif' }}>
        <h1>Weekly Best Deals</h1>
        <p>Check out these amazing deals:</p>
        <ul>
          {deals.map((deal) => (
            <li key={deal.id}>
              <a
                href={deal.url}
                style={{ color: '#1a73e8', textDecoration: 'none' }}
              >
                {deal.title}
              </a>{' '}
              – ${deal.price}
            </li>
          ))}
        </ul>
      </body>
    </html>
  );
}
