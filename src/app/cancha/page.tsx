import type { Metadata } from 'next';
import { Cancha } from './Cancha';

export const metadata: Metadata = { title: 'Cancha' };

export default function Page() {
  return <Cancha />;
}
