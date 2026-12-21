import type { Metadata } from 'next';
import { Jugadores } from './Jugadores';

export const metadata: Metadata = { title: 'Jugadores' };

export default function Page() {
  return <Jugadores />;
}
