import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TimEditor — Video Studio',
  description: 'Personal video editor',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;700&display=swap');
        `}</style>
      </head>
      <body style={{ fontFamily: "'DM Sans', system-ui, sans-serif", background: '#080810', color: 'white', overflow: 'hidden' }}>
        {children}
      </body>
    </html>
  );
}
