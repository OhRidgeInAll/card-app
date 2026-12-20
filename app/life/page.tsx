import type { Metadata } from 'next';
import LifeCounter from '@/components/LifeCounter';

export const metadata: Metadata = {
  title: 'Life Counter',
};

export default function LifePage() {
  return <LifeCounter />;
}
