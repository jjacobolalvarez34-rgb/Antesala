import { permanentRedirect } from 'next/navigation';

/** La portada nueva ya es la principal (D-131): el enlace viejo lleva a /. */
export default function PortadaNuevaPage() {
  permanentRedirect('/');
}
