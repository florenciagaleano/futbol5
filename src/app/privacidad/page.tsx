import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_NAME, CONTACTO, DESARROLLADOR, PRIVACIDAD_ACTUALIZADA } from '@/lib/app';

export const metadata: Metadata = { title: 'Política de privacidad' };

// Si cambia qué datos se tratan (nuevo SDK, analítica, cuentas), actualizá este texto
// y el formulario de seguridad de datos (taller/brain/futbol5/tienda.md).
export default function Privacidad() {
  return (
    <article className="py-6 leading-relaxed">
      <Link href="/" className="text-cancha underline">
        ← Volver
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-cancha-oscuro">Política de privacidad de {APP_NAME}</h1>
      <p className="mt-1 text-sm text-stone-500">Última actualización: {PRIVACIDAD_ACTUALIZADA}</p>

      <h2 className="mt-6 text-lg font-bold">Quién es responsable</h2>
      <p className="mt-2">
        {APP_NAME} es una app de {DESARROLLADOR ?? 'su desarrolladora, que figura en la ficha de Google Play'}.
        {CONTACTO ? (
          <>
            {' '}
            Contacto:{' '}
            <a className="underline" href={`mailto:${CONTACTO}`}>
              {CONTACTO}
            </a>
            .
          </>
        ) : null}
      </p>

      <h2 className="mt-6 text-lg font-bold">Resumen</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>No hace falta crear una cuenta ni dar tu nombre, mail o teléfono.</li>
        <li>
          Los jugadores que cargás (nombre, nivel y si atajan), los equipos y lo de la cancha se guardan solo en tu
          teléfono. No los mandamos a ningún servidor.
        </li>
        <li>La app muestra anuncios de Google AdMob, que puede recolectar algunos datos del dispositivo, como se explica abajo.</li>
      </ul>

      <h2 className="mt-6 text-lg font-bold">Datos que guarda la app</h2>
      <p className="mt-2">
        Los nombres y niveles de los jugadores, quiénes juegan, los equipos armados, el monto de la cancha y quién ya
        pagó quedan en el almacenamiento interno de la app, en tu teléfono. Nadie más los ve. Se borran si los borrás
        desde la app, si borrás los datos de la app desde los ajustes de Android o si la desinstalás.
      </p>

      <h2 className="mt-6 text-lg font-bold">Cuando compartís</h2>
      <p className="mt-2">
        Si tocás &quot;Compartir&quot;, la app arma un texto con los equipos o con lo que pone cada uno y abre el menú
        de compartir de tu teléfono. Vos elegís a quién mandarlo (por ejemplo, un grupo de WhatsApp). Los niveles de los
        jugadores nunca van en ese texto.
      </p>

      <h2 className="mt-6 text-lg font-bold">Anuncios de nuestras apps</h2>
      <p className="mt-2">
        A veces la app muestra anuncios de otras apps nuestras (marcados &quot;Nuestras apps&quot;). No recolectan
        ningún dato: son una imagen y un link. Si tocás uno, se abre en el navegador una página de esa app, con una
        marca en el link (utm_source=futbol5) que solo dice que llegaste desde {APP_NAME}. Esa página tiene su propia
        política de privacidad.
      </p>

      <h2 className="mt-6 text-lg font-bold">Anuncios (Google AdMob)</h2>
      <p className="mt-2">
        Para que la app sea gratis mostramos anuncios de Google AdMob. Google puede recolectar y usar, según sus propias
        políticas, datos como el identificador de publicidad del dispositivo, la dirección IP (de la que puede inferir
        una ubicación aproximada), información del dispositivo y del sistema, interacciones con la app y con los
        anuncios, y datos de fallas y rendimiento de la app (por ejemplo, si se cierra sola o cuánto tarda en abrir).
        Los usa para mostrar y medir anuncios, prevenir fraude y, si corresponde y lo aceptaste, personalizarlos.
      </p>
      <p className="mt-2">
        Podés restablecer o eliminar tu ID de publicidad, o pedir que no se usen anuncios personalizados, desde los
        ajustes de Android (Google → Anuncios / Privacidad → Anuncios). Si estás en una región donde se exige
        consentimiento, la app te lo pide al abrirla y podés cambiarlo después.
      </p>
      <p className="mt-2">
        Más información:{' '}
        <a
          className="underline"
          href="https://policies.google.com/technologies/partner-sites"
          target="_blank"
          rel="noopener noreferrer"
        >
          cómo usa Google los datos de las apps que usan sus servicios
        </a>
        .
      </p>

      <h2 className="mt-6 text-lg font-bold">Lo que no hacemos</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>No vendemos datos.</li>
        <li>No pedimos acceso a contactos, fotos, micrófono ni ubicación precisa.</li>
        <li>No usamos herramientas de analítica propias.</li>
      </ul>

      <h2 className="mt-6 text-lg font-bold">Chicos</h2>
      <p className="mt-2">La app no está dirigida a menores de 13 años.</p>

      <h2 className="mt-6 text-lg font-bold">Cambios y contacto</h2>
      <p className="mt-2">
        Si cambia esta política, actualizamos la fecha de arriba.{' '}
        {CONTACTO ? (
          <>
            Para cualquier consulta escribinos a{' '}
            <a className="underline" href={`mailto:${CONTACTO}`}>
              {CONTACTO}
            </a>
            .
          </>
        ) : (
          <>Para cualquier consulta, usá el mail de contacto que figura en la ficha de la app en Google Play.</>
        )}
      </p>
    </article>
  );
}
