import type { Metadata } from 'next';
import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';
import '../styles/themes.css';

export const metadata: Metadata = {
  title: 'Card collection',
  description: 'Personal card collection, deck, and pricing tracker',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
