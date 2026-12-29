/** Todos los textos de la portada, / y /en/. Una clave que falte en un idioma es un error de `astro check`. */
import type { Lang } from './types';

type Lineas = readonly [string, string];
type Cuatro = readonly [string, string, string, string];

/** lo que cualquier escena puede añadir: una nota bajo cada frase (en su orden) y «cómo está hecho» en el texto final */
interface Detalles {
  notas?: readonly string[];
  tecnica?: readonly (readonly [string, string])[];
}

interface Anuncio {
  titulo: string;
  zona: string;
  datos: string;
}

export interface CarreteContent {
  ruta: string;
  /** el enlace al otro idioma, en la cabecera de la tira */
  otro: { lang: Lang; texto: string };
  titulo: string;
  descripcion: string;
  /** texto alternativo de la tarjeta og */
  ogAlt: string;
  nombre: string;
  oficio: string;
  cv: string;
  comun: {
    principal: string;
    volver: string;
    volverTira: string;
    descargarCv: string;
    otraPestana: string;
    contacto: string;
  };
  tira: {
    linea: string;
    carrusel: string;
    etiqueta: string;
    proyectos: string;
    verProyecto: string;
    verExperiencia: string;
    /** la portada: cómo se sigue, y el nombre del botón que vuelve a ella */
    pista: string;
    portada: string;
  };
  nuxxo: Detalles & {
    linea: string;
    pista: string;
    pantallas: string;
    frases: readonly [string, string, string, string, string, string, string, string, string, string, string];
    desarrollo: string;
    publicada: string;
    appStore: string;
    googlePlay: string;
    ejemplo: string;
  };
  acm: Detalles & {
    nombre: string;
    linea: string;
    pista: string;
    pantallas: string;
    frases: readonly [string, string, string, string, string, string, string, string, string];
    proposito: string;
    pila: string;
    ejemplo: string;
  };
  infraestudio: Detalles & {
    nombre: string;
    linea: string;
    pista: string;
    pantallas: string;
    frases: readonly [string, string, string, string, string, string, string];
    proposito: string;
    pila: string;
    ejemplo: string;
  };
  nido: Detalles & {
    linea: string;
    pista: string;
    pantallas: string;
    frases: readonly [string, string, string, string, string, string];
    desarrollo: string;
    pila: string;
    sitio: string;
    visitar: string;
    /** la web de Nido, hecha en código, con sus textos en cada idioma */
    web: {
      habana: string;
      lema: Lineas;
      sublema: Lineas;
      verTodo: string;
      comprar: string;
      alquilar: string;
      cercaDeMi: string;
      buscarMapa: string;
      donde: string;
      dondeCorto: string;
      municipio: string;
      tipos: string;
      buscar: string;
      sugerencias: readonly (readonly [string, string])[];
      cuantas: string;
      relevancia: string;
      particular: string;
      anuncios: readonly [Anuncio, Anuncio, Anuncio, Anuncio, Anuncio];
      lugares: { cuba: string; habana: string };
      migas: readonly [string, string, string];
      verFotos: string;
      guardar: string;
      compartir: string;
      verMapa: string;
      cambio: string;
      casaDatos: readonly [string, string, string, string];
      anuncia: string;
      entrarContactar: string;
      sinCuenta: string;
      creala: string;
      inmobiliarias: string;
      blog: string;
      tipoPropiedad: string;
      precio: string;
      filtros: string;
      publicar: string;
      entrar: string;
      enVenta: string;
      botonMapa: string;
      contactar: string;
      /* barrios y filtros */
      vedado: { nombre: string; zona: string };
      miramar: { nombre: string; zona: string };
      cuantasVedado: string;
      cuantasBarrios: string;
      cuantasFiltradas: string;
      /** en el teléfono, el título corto */
      cuantasCorto: string;
      dosBarrios: string;
      anadeOtro: string;
      otras: string;
      habitaciones: string;
      banos: string;
      cualquiera: string;
      rasgos: readonly [string, string, string, string, string, string, string, string];
      restablecer: string;
      aplicar: string;
      limpiar: string;
    };
  };
  timegen: Detalles & {
    nombre: string;
    linea: string;
    pista: string;
    pantallas: string;
    frases: Cuatro;
    desarrollo: string;
    periodo: string;
    ejemplo: string;
    tiendas: readonly (readonly [string, string])[];
    /** las pantallas de TimeGen 2.4, hechas en código; las de Inure solo existen en inglés */
    app: {
      activos: string;
      archivados: string;
      proyecto: string;
      otroProyecto: string;
      notas: string;
      trabajando: string;
      horas: string;
      descanso: string;
      ubicacion: string;
      descansar: string;
      finalizar: string;
      tareas: string;
      sinTareas: string;
      comenzar: string;
      tablero: string;
      actividades: string;
      entrada: string;
      salida: string;
      /** la salida que se acaba de fichar */
      ahora: string;
      /** de la más reciente a la más antigua */
      cuando: readonly string[];
    };
  };
  contacto: Detalles & {
    nombre: string;
    pista: string;
    etapas: readonly { nombre: string; cargo: string; frase: string }[];
    pregunta: string;
    busco: string;
    copiar: string;
    copiado: string;
    seleccionado: string;
    noCopiado: string;
  };
}

const es: CarreteContent = {
  ruta: '/',
  otro: { lang: 'en', texto: 'English' },
  titulo: 'Ernesto García, desarrollador full-stack',
  descripcion: 'Portafolio de Ernesto García, desarrollador full-stack: web, backend y mobile. Nuxxo, Plataforma ACM, Nido, Infraestudio, TimeGen e Inure.',
  ogAlt: 'El Malecón de La Habana al atardecer, con el nombre Ernesto García y la línea «Desarrollador full-stack. Web, backend y mobile.»',
  nombre: 'Ernesto García',
  oficio: 'desarrollador full-stack',
  cv: '/cv/CV_Ernesto_Garcia_ES.pdf',
  comun: {
    principal: 'Principal',
    volver: 'Volver',
    volverTira: 'Volver a la tira',
    descargarCv: 'Descargar CV',
    otraPestana: '(se abre en otra pestaña)',
    contacto: 'Contacto',
  },
  tira: {
    linea: 'Desarrollador full-stack. Web, backend y mobile.',
    carrusel: 'carrusel',
    etiqueta: 'Carrete de proyectos',
    proyectos: 'Proyectos',
    verProyecto: 'Ver proyecto',
    verExperiencia: 'Ver experiencia',
    pista: 'Desliza para ver los proyectos',
    portada: 'Ver la portada',
  },
  nuxxo: {
    linea: 'Renta de autos de lujo en iOS y Android',
    pista: 'Desliza para ver la app',
    pantallas:
      'Pantallas de la app de Nuxxo, en un solo recorrido. Se reserva un BMW M4 2023: desde Explorar, su ficha; en el calendario, del 14 al 18 de enero, con recogida y devolución a las 7:30; la ficha con las fechas y el punto de recogida; el resumen con el precio, 1,436.92 dólares, y la aceptación de los dos acuerdos; la firma, la hoja de pago de Stripe con una tarjeta de prueba y el aviso de pago exitoso. Después, en el detalle de la renta, se extiende hasta el 20: se revisa la diferencia de 718.46 dólares, se confirma y los dos cobros quedan en Pagos. El administrador cambia el auto de la renta y ve los ingresos, los incidentes, los días rentados y el historial del BMW M4. Al final, en un portátil, la web de Nuxxo: la lista de autos y la ficha del mismo BMW M4.',
    frases: [
      'Catálogo de autos disponibles.',
      'Ficha completa de cada auto.',
      'Selección de las fechas de renta.',
      'Resumen de precio, acuerdos y firma.',
      'Pago integrado con Stripe.',
      'Confirmación de la renta.',
      'Extensión de la renta.',
      'Registro de cada cobro.',
      'Cambio de auto desde la administración.',
      'Ingresos y costos de cada auto.',
      'El mismo auto en la web de Nuxxo, desarrollada por el equipo.',
    ],
    notas: [
      'Una sola base de código en Flutter para iOS y Android, en español y en inglés.',
      'Las fotos quedan en caché y se ajustan al tamaño de la pantalla.',
      'Las horas se validan en la zona horaria del auto, con un reloj sincronizado con el servidor.',
      'El total se valida en el servidor y cada reserva lleva su clave de idempotencia.',
      'Tarjetas nuevas y guardadas, con autenticación 3D Secure.',
      'La confirmación del pago llega a la app en tiempo real.',
      'La API calcula la diferencia en días, seguro e impuestos, y el cliente la revisa antes de confirmar.',
      'Historial de pagos por renta, con el concepto, la fecha y la tarjeta de cada cobro.',
      'Cliente, proveedor y administrador comparten la misma app, con funciones según su rol.',
      'Ingreso neto, incidentes y días rentados, mes a mes.',
    ],
    tecnica: [
      ['App', 'Flutter, con 58 módulos organizados en capas de datos, lógica e interfaz'],
      ['Pagos', 'Stripe, con tarjetas guardadas, 3D Secure y claves de idempotencia'],
      ['Tiempo real', 'Chat, notificaciones y estado de los pagos, con SignalR y Firebase'],
      ['Sesión', 'Renovación automática del token y almacenamiento seguro de credenciales'],
      ['Pruebas', 'Más de 1,000 casos unitarios y de widgets, y monitoreo de errores con Sentry'],
    ],
    ejemplo: 'Capturas reales de la app, con datos de ejemplo. La hoja de Stripe está recreada.',
    desarrollo: 'Desarrollo de la app móvil en Flutter para Nova Luxury Rental Corp. (Miami).',
    publicada: 'Disponible en el App Store desde abril de 2026, con más de 20 versiones publicadas y una valoración de 5.0 (15 calificaciones).',
    appStore: 'Ver en el App Store',
    googlePlay: 'Ver en Google Play',
  },
  acm: {
    nombre: 'Plataforma ACM',
    linea: 'Herramienta de tasación inmobiliaria',
    pista: 'Desliza para ver la herramienta',
    pantallas:
      'Pantallas de la herramienta con propiedades de ejemplo. El agente pega ocho enlaces de publicaciones, que se leen; toca Propiedades y ve la superficie y el precio por metro cuadrado de cada una; toca Comparables y ve la comparación de ocho propiedades y el semáforo de precios, con una zona de venta desde 176.451 dólares, una zona de prueba hasta 197.442 y una zona de riesgo de no venta desde 216.359; y toca Conclusión, con un valor recomendado de 196.152 dólares y un rango de 176.451 a 222.258. La envía a revisión y confirma el envío. El administrador la abre desde «Por revisar», agrega una observación obligatoria sobre uno de los comparables, escribe el fundamento y pide correcciones. El agente abre el aviso, deja ese comparable fuera y vuelve a enviar la tasación. El administrador abre la segunda presentación y la aprueba.',
    frases: [
      'Importación de publicaciones desde sus enlaces.',
      'Lectura y organización automática de los datos.',
      'Comparación por precio del metro cuadrado.',
      'Zonas de precio: venta, prueba y riesgo.',
      'Valor recomendado, con su fundamento.',
      'Envío de la tasación a revisión.',
      'Revisión del administrador y solicitud de correcciones.',
      'Aviso al agente y corrección de la tasación.',
      'Aprobación final de la tasación.',
    ],
    notas: [
      'Una extensión de Chrome captura las publicaciones de Zonaprop, Argenprop y Mercado Libre.',
      'Un adaptador por portal extrae en el servidor el precio, la superficie y las características.',
      'Sobre superficie homogeneizada: la semicubierta pondera 0,5 y la descubierta 0,3.',
      'La web y la API comparten el mismo motor de valoración.',
      'Cada envío guarda una versión inmutable del análisis.',
      'El flujo tiene nueve estados, con transiciones validadas en el dominio.',
      'Permisos por rol y datos aislados por inmobiliaria con Row Level Security.',
      'El cambio de estado, la auditoría y el aviso se guardan en una sola transacción.',
      'Control de concurrencia por versión: cada decisión se aplica sobre la última tasación.',
    ],
    tecnica: [
      ['Web', 'React y Vite, con una extensión de Chrome'],
      ['API', 'Fastify y TypeScript, con arquitectura hexagonal en un monorepo'],
      ['Datos', 'PostgreSQL 17 con Row Level Security y versiones inmutables'],
      ['Acceso', 'Roles, sesiones revocables y verificación en dos pasos'],
      ['Pruebas', 'Unos 200 casos en el dominio, la API, la extensión y la interfaz'],
    ],
    proposito: 'Plataforma de tasación inmobiliaria, de la captura de publicaciones al informe final.',
    pila: 'En desarrollo, en fase piloto en el mercado argentino.',
    ejemplo: 'Capturas reales con datos de ejemplo.',
  },
  infraestudio: {
    nombre: 'Infraestudio',
    linea: 'Web y panel de contenidos para un estudio de arquitectura de La Habana',
    pista: 'Desliza para ver la web y su panel',
    pantallas: 'La web pública de Infraestudio lista los proyectos de arquitectura. En el panel, el administrador lleva «Dos volúmenes» de la quinta posición a la primera, guarda el orden y la web lo muestra primero. Después abre el proyecto en el editor, cambia la distribución de la galería de cuadrícula a collage, comprueba la vista previa, publica los cambios y el proyecto queda así en la web.',
    frases: [
      'Proyectos del estudio en la web pública.',
      'Orden de los proyectos, desde el panel.',
      'Nuevo orden aplicado en la web.',
      'Composición de cada proyecto por bloques.',
      'Vista previa para ordenador y teléfono.',
      'Publicación de los cambios.',
      'Resultado final en la web.',
    ],
    notas: [
      'Páginas generadas en el servidor con Astro, y cada foto en cuatro tamaños según la pantalla.',
      'Cada sección guarda su propio orden, con control de versión y registro de cada cambio.',
      'Cada proyecto tiene su dirección; si cambia, la anterior redirige a la nueva.',
      'Seis tipos de bloque que se combinan: texto, encabezado, imagen, texto con imagen, galería y contacto.',
      'La vista previa usa las mismas plantillas que la web pública.',
      'El borrador y la versión publicada se guardan por separado, con un historial para recuperar versiones anteriores.',
      'Contenido en español y en inglés, con la misma composición en los dos idiomas.',
    ],
    tecnica: [
      ['Web', 'Astro y Vue, con la parte pública generada en el servidor'],
      ['API', 'Java 21 y Spring Boot 4, como monolito modular'],
      ['Datos', 'PostgreSQL y Flyway, con borradores, versiones publicadas e historial'],
      ['Imágenes', 'Variantes en cuatro tamaños y almacenamiento en Cloudflare R2'],
      ['Acceso', 'Dos roles, sesiones guardadas en la base de datos y protección CSRF'],
      ['Pruebas', 'Más de 150 casos entre la web y la API, y reglas de arquitectura verificadas en cada cambio'],
    ],
    proposito: 'Desarrollo integral de la web pública, el panel de contenidos y la API.',
    pila: 'Proyecto en fase de rediseño visual.',
    ejemplo: 'Capturas reales con fotografías del estudio y nombres de ejemplo.',
  },
  nido: {
    linea: 'Casas y apartamentos en venta y alquiler en toda Cuba',
    pista: 'Desliza para ver la web',
    pantallas:
      'Pantallas de la web de Nido: la portada, con el buscador donde se escribe «La Habana»; los resultados, con las casas en tarjetas y sus precios sobre un mapa de La Habana; en esos resultados se eligen los barrios de Vedado y Miramar, el mapa dibuja sus límites y en el panel de filtros se marcan tres habitaciones o más, respaldo eléctrico y cisterna, y quedan dos casas; la ficha de un apartamento, con sus fotos, el precio en dólares y en pesos cubanos, sus datos y el botón para contactar; y la versión para el teléfono.',
    frases: [
      'Búsqueda por provincia, municipio o reparto.',
      'Resultados situados en el mapa.',
      'Selección de barrios, con sus límites en el mapa.',
      'Filtros adaptados a la vivienda en Cuba.',
      'Ficha completa de cada propiedad.',
      'Interfaz adaptada al teléfono.',
    ],
    notas: [
      'Búsqueda tolerante a erratas y tildes, resuelta en PostgreSQL.',
      'El mapa carga las propiedades del área visible y se actualiza al moverlo.',
      '480 contornos de zonas de Cuba, con datos de OpenStreetMap.',
      'Zonas, precio, habitaciones y extras quedan en la URL: cada búsqueda es un enlace que se puede compartir.',
      'Cada foto se procesa en segundo plano a AVIF y WebP, en cuatro tamaños.',
      'Cada página tiene un presupuesto de JavaScript que se verifica en la integración continua.',
    ],
    tecnica: [
      ['Web', 'Next.js 16 y React 19, con ISR, hreflang y datos estructurados'],
      ['API', 'NestJS, con 18 módulos hexagonales y contrato OpenAPI'],
      ['Datos', 'PostgreSQL 17 y Prisma, con la búsqueda y la cola de fotos en la misma base'],
      ['Pruebas', 'Más de 1,100 casos, y migraciones verificadas en PostgreSQL en cada cambio'],
      ['Operación', 'Railway y Cloudflare, con copias diarias cifradas en Backblaze B2'],
    ],
    desarrollo: 'Diseño y desarrollo integral de la web, la API y la base de datos.',
    pila: 'En producción, con más de 2,400 propiedades en venta en toda Cuba.',
    sitio: 'https://nidocuba.com',
    visitar: 'Visitar nidocuba.com',
    web: {
      habana: 'La Habana',
      lema: ['Tu casa en Cuba', 'empieza aquí'],
      sublema: ['Casas y apartamentos en', 'venta y alquiler en toda Cuba.'],
      verTodo: 'Ver todo',
      comprar: 'Comprar',
      alquilar: 'Alquilar',
      cercaDeMi: 'Cerca de mí',
      buscarMapa: 'Buscar en el mapa',
      donde: '¿Dónde quieres vivir? Reparto, municipio o provincia',
      dondeCorto: '¿Dónde quieres vivir?',
      municipio: 'Municipio o reparto',
      tipos: 'Todos los tipos',
      buscar: 'Buscar',
      sugerencias: [
        ['La Habana', 'Provincia'],
        ['La Habana Vieja', 'La Habana'],
        ['La Habana del Este', 'La Habana'],
      ],
      cuantas: '9 casas y apartamentos en venta en La Habana',
      relevancia: 'Relevancia',
      particular: 'Particular',
      anuncios: [
        { titulo: 'Apartamento con balcón', zona: 'Vedado, La Habana', datos: '3 hab., 2 baños, 96 m²' },
        { titulo: 'Casa de puntal alto', zona: 'Miramar, La Habana', datos: '2 hab., 1 baño, 78 m²' },
        { titulo: 'Apartamento en segundo piso', zona: 'Cerro, La Habana', datos: '2 hab., 1 baño, 64 m²' },
        { titulo: 'Apartamento en esquina', zona: 'Miramar, La Habana', datos: '3 hab., 1 baño, 110 m²' },
        { titulo: 'Apartamento con vista a la calle', zona: 'Vedado, La Habana', datos: '2 hab., 2 baños, 105 m²' },
      ],
      lugares: { cuba: 'Cuba', habana: 'La Habana' },
      migas: ['Venta', 'La Habana', 'Vedado'],
      verFotos: 'Ver las 12 fotos',
      guardar: 'Guardar',
      compartir: 'Compartir',
      verMapa: 'Ver en mapa',
      cambio: '≈ 40,740,000 CUP, tasa informal de hoy 970',
      casaDatos: ['3 habitaciones', '2 baños', '96 m²', '2º piso'],
      anuncia: 'Anuncia en Nido',
      entrarContactar: 'Entrar para contactar',
      sinCuenta: '¿No tienes cuenta?',
      creala: 'Créala gratis',
      inmobiliarias: 'Inmobiliarias',
      blog: 'Blog',
      tipoPropiedad: 'Tipo de propiedad',
      precio: 'Precio',
      filtros: 'Filtros',
      publicar: 'Publicar gratis',
      entrar: 'Entrar',
      enVenta: '9 en venta en La Habana',
      botonMapa: 'Ver mapa',
      contactar: 'Contactar',
      vedado: { nombre: 'Vedado', zona: 'Plaza de la Revolución, La Habana' },
      miramar: { nombre: 'Miramar', zona: 'Playa, La Habana' },
      cuantasVedado: '2 casas y apartamentos en venta en Vedado',
      cuantasBarrios: '4 casas y apartamentos en venta en Vedado y Miramar',
      cuantasFiltradas: '2 casas y apartamentos en venta en Vedado y Miramar',
      cuantasCorto: '2 en venta en Vedado y Miramar',
      dosBarrios: 'Vedado y Miramar',
      anadeOtro: 'Añade otro lugar',
      otras: 'Otras características',
      habitaciones: 'Habitaciones',
      banos: 'Baños',
      cualquiera: 'Cualquiera',
      rasgos: ['Respaldo eléctrico', 'Circuito priorizado', 'Gas de la calle', 'Cisterna', 'Piscina', 'Garaje', 'Placa libre', 'Amueblada'],
      restablecer: 'Restablecer',
      aplicar: 'Aplicar',
      limpiar: 'Limpiar',
    },
  },
  timegen: {
    nombre: 'TimeGen e Inure',
    linea: 'Control horario con GPS y facturación, para una empresa noruega',
    pista: 'Desliza para ver las apps',
    pantallas:
      'Pantallas de TimeGen en el teléfono: el tablero; la hoja de fichaje, con un mapa donde el punto de ubicación avanza hasta la obra y el botón para comenzar a trabajar se activa; el tablero ya fichado, donde el reloj va de las 08:00 a las 16:30, las horas de trabajo suben hasta 8.0 y se finaliza la hoja; y la lista de actividades, con la salida arriba. Después, las pantallas de Inure, en inglés: el resumen de ventas y facturas y el menú de operaciones.',
    frases: ['Fichaje según la ubicación.', 'Control de la jornada laboral.', 'Historial completo de fichajes.', 'Gestión de ventas y facturas.'],
    notas: [
      'El fichaje se habilita dentro del radio del centro de trabajo, con geofencing.',
      'Horas de trabajo y de descanso registradas por proyecto.',
      'Cada entrada y salida queda en el historial, en el idioma de cada usuario.',
      'Inure: ventas, facturas, gastos, artículos y contactos en una segunda app.',
    ],
    desarrollo: 'Desarrollo de las dos apps móviles, desde la arquitectura inicial hasta la publicación en tiendas.',
    periodo: 'Proyecto realizado entre 2023 y 2025.',
    tecnica: [
      ['TimeGen', 'Flutter para iOS y Android: fichaje con GPS y geofencing, tareas, incidentes y prevención'],
      ['Inure', 'Ventas, facturas, gastos, artículos y contactos'],
      ['Backend', 'Recuperación de un sistema en Java y Spring Boot: diagnóstico, dependencias al día y migración de datos'],
      ['Equipo', 'Responsable mobile y guía técnica de un segundo desarrollador'],
    ],
    ejemplo: 'Pantallas recreadas con datos de ejemplo.',
    tiendas: [
      ['TimeGen en el App Store', 'https://apps.apple.com/es/app/timegen-control-horario-gps/id6479860764'],
      ['Inure en el App Store', 'https://apps.apple.com/es/app/inure/id6757167097'],
    ],
    app: {
      activos: 'Activos',
      archivados: 'Archivados',
      proyecto: 'Reforma Calle Mayor',
      otroProyecto: 'Limpieza Edificio Alba',
      notas: 'Agregar notas',
      trabajando: 'Actualmente trabajando',
      horas: 'horas de trabajo',
      descanso: 'horas de descanso',
      ubicacion: 'Calle Mayor, 18',
      descansar: 'Descansar',
      finalizar: 'Finalizar Hoja',
      tareas: 'Tareas',
      sinTareas: 'No hay tareas asignadas',
      comenzar: 'Comenzar a Trabajar',
      tablero: 'TABLERO',
      actividades: 'ACTIVIDADES',
      entrada: 'Has Fichado en el proyecto',
      salida: 'Has Salido en el proyecto',
      ahora: 'hace un momento',
      cuando: ['hace 8 horas', 'hace un día', 'hace un día', 'hace 4 días', 'hace 4 días', 'hace 8 días'],
    },
  },
  contacto: {
    nombre: 'Experiencia y contacto',
    pista: 'Desliza para subir',
    /* de la más antigua a la actual: subir es avanzar */
    etapas: [
      {
        nombre: 'Universidad de las Ciencias Informáticas',
        cargo: 'Ingeniería en Ciencias Informáticas, de 2019 a 2024',
        frase: 'Tesis: módulos para la plataforma académica Akademos, con Flutter en el cliente y Go en el backend.',
      },
      {
        nombre: 'Inure',
        cargo: 'Desarrollador de software y responsable mobile, de 2023 a diciembre de 2025',
        frase: 'Desarrollo desde la base de dos apps: TimeGen, de control horario con GPS, e Inure, de facturación. Recuperación y actualización de un backend heredado en Java y Spring Boot.',
      },
      {
        nombre: 'Nova Luxury Rental',
        cargo: 'Desarrollador mobile, desde septiembre de 2025',
        frase: 'Responsable de Nuxxo para iOS y Android: reservas, pagos con Stripe, chat en tiempo real y administración de la flota. Publicada en abril de 2026, con una valoración de 5.0 en el App Store.',
      },
      {
        nombre: 'Nido, Plataforma ACM e Infraestudio',
        cargo: 'Productos propios y proyectos para clientes',
        frase: 'Desarrollo integral de Nido, portal inmobiliario en producción con más de 2,400 propiedades; Plataforma ACM, herramienta de tasación inmobiliaria; e Infraestudio, web y panel de contenidos para un estudio de arquitectura.',
      },
    ],
    pregunta: 'Disponible para nuevas oportunidades',
    busco: 'Desarrollo web, backend y mobile, en remoto desde Matanzas, Cuba.',
    copiar: 'Copiar correo',
    copiado: 'Correo copiado',
    seleccionado: 'Correo seleccionado',
    noCopiado: 'No se pudo copiar. El correo quedó seleccionado.',
  },
};

const en: CarreteContent = {
  ruta: '/en/',
  otro: { lang: 'es', texto: 'Español' },
  titulo: 'Ernesto García, full-stack developer',
  descripcion: 'Portfolio of Ernesto García, full-stack developer: web, backend and mobile. Nuxxo, ACM Platform, Nido, Infraestudio, TimeGen and Inure.',
  ogAlt: 'The Malecón in Havana at sunset, with the name Ernesto García and the line “Full-stack developer. Web, backend and mobile.”',
  nombre: 'Ernesto García',
  oficio: 'full-stack developer',
  cv: '/cv/CV_Ernesto_Garcia_EN.pdf',
  comun: {
    principal: 'Main',
    volver: 'Back',
    volverTira: 'Back to the reel',
    descargarCv: 'Download CV',
    otraPestana: '(opens in a new tab)',
    contacto: 'Contact',
  },
  tira: {
    linea: 'Full-stack developer. Web, backend and mobile.',
    carrusel: 'carousel',
    etiqueta: 'Project reel',
    proyectos: 'Projects',
    verProyecto: 'View project',
    verExperiencia: 'View experience',
    pista: 'Scroll to see the projects',
    portada: 'View the cover',
  },
  nuxxo: {
    linea: 'Luxury car rental on iOS and Android',
    pista: 'Scroll to see the app',
    pantallas:
      'Screens of the Nuxxo app, in a single flow. A 2023 BMW M4 is booked: from Explore, its page; in the calendar, January 14 to 18, with pickup and return at 7:30; the car page with the dates and the pickup point; the summary with the price, 1,436.92 dollars, and both agreements accepted; the signature, the Stripe payment sheet with a test card and the successful payment notice. Then, on the rental details, it is extended to the 20th: the 718.46 dollar difference is reviewed and confirmed, and both charges appear under Payments. The administrator swaps the car on the rental and sees the revenue, incidents, rented days and history of the BMW M4. Last, on a laptop, the Nuxxo website: the list of cars and the page for the same BMW M4.',
    frases: [
      'Catalog of available cars.',
      'Full details for every car.',
      'Rental date selection.',
      'Price summary, agreements and signature.',
      'Built-in payment with Stripe.',
      'Rental confirmation.',
      'Rental extension.',
      'A record of every charge.',
      'Car replacement from the admin side.',
      'Income and costs for each car.',
      'The same car on the Nuxxo website, developed by the team.',
    ],
    notas: [
      'One Flutter codebase for iOS and Android, in Spanish and English.',
      'Photos are cached and sized to the screen.',
      'Times are validated in the car\'s time zone, with a clock synced to the server.',
      'The total is validated on the server, and each booking carries its own idempotency key.',
      'New and saved cards, with 3D Secure authentication.',
      'Payment confirmation reaches the app in real time.',
      'The API works out the difference in days, insurance and taxes, and the customer reviews it before confirming.',
      'Payment history per rental, with the description, date and card for each charge.',
      'Customers, providers and administrators share the same app, with features based on their role.',
      'Net revenue, incidents and days rented, month by month.',
    ],
    tecnica: [
      ['App', 'Flutter, with 58 modules organized into data, logic and UI layers'],
      ['Payments', 'Stripe, with saved cards, 3D Secure and idempotency keys'],
      ['Real time', 'Chat, notifications and payment status, with SignalR and Firebase'],
      ['Session', 'Automatic token refresh and secure credential storage'],
      ['Tests', 'Over 1,000 unit and widget cases, and error monitoring with Sentry'],
    ],
    ejemplo: 'Real app captures with sample data. The Stripe sheet is a recreation.',
    desarrollo: 'Mobile app development in Flutter for Nova Luxury Rental Corp. (Miami).',
    publicada: 'Available on the App Store since April 2026, with more than 20 releases and a 5.0 rating (15 ratings).',
    appStore: 'View on the App Store',
    googlePlay: 'View on Google Play',
  },
  acm: {
    nombre: 'ACM Platform',
    linea: 'Real estate valuation tool',
    pista: 'Scroll to see the tool',
    pantallas:
      'Screens of the tool with example properties. The agent pastes eight listing links, which are read; taps Properties and sees the floor area and price per square metre of each one; taps Comparables and sees eight properties compared and the price traffic light, with a selling zone from 176,451 dollars, a testing zone up to 197,442 and a zone where it risks not selling from 216,359; and taps Conclusion, with a recommended value of 196,152 dollars and a range from 176,451 to 222,258. The agent submits it for review and confirms. The administrator opens it from the review queue, adds a mandatory comment about one of the comparables, writes the reason and asks for changes. The agent opens the notice, leaves that comparable out and submits the valuation again. The administrator opens the second submission and approves it.',
    frases: [
      'Listing import from their links.',
      'Automatic data extraction and sorting.',
      'Comparison by price per square metre.',
      'Price zones: sale, test and risk.',
      'Recommended value, with its reasoning.',
      'Valuation submitted for review.',
      'Administrator review and change requests.',
      'Agent notification and valuation update.',
      'Final approval of the valuation.',
    ],
    notas: [
      'A Chrome extension captures listings from Zonaprop, Argenprop and Mercado Libre.',
      'One adapter per portal extracts price, floor area and features on the server.',
      'On weighted floor area: semi-covered space counts 0.5 and open space 0.3.',
      'The web app and the API share the same valuation engine.',
      'Each submission stores an immutable version of the analysis.',
      'The workflow has nine states, with transitions validated in the domain.',
      'Role-based permissions, and data isolated per agency with Row Level Security.',
      'The state change, the audit record and the notice are saved in a single transaction.',
      'Version-based concurrency control: each decision applies to the latest valuation.',
    ],
    tecnica: [
      ['Web', 'React and Vite, with a Chrome extension'],
      ['API', 'Fastify and TypeScript, with hexagonal architecture in a monorepo'],
      ['Data', 'PostgreSQL 17 with Row Level Security and immutable versions'],
      ['Access', 'Roles, revocable sessions and two-step verification'],
      ['Tests', 'About 200 cases across the domain, API, extension and UI'],
    ],
    proposito: 'Real estate valuation platform, from listing capture to the final report.',
    pila: 'In development, in a pilot phase in the Argentine market.',
    ejemplo: 'Real screenshots with sample data. The tool is in Spanish.',
  },
  infraestudio: {
    nombre: 'Infraestudio',
    linea: 'Website and content manager for an architecture studio in Havana',
    pista: 'Scroll to see the website and its admin panel',
    pantallas: 'Infraestudio\'s public website lists the architecture projects. In the admin panel, the admin moves “Dos volúmenes” from fifth to first place, saves the order and the website shows it first. They then open the project in the editor, change the gallery layout from grid to collage, check the preview, publish the changes, and this is how the project looks on the website.',
    frases: [
      'The studio\'s projects on the public website.',
      'Project order, set from the admin panel.',
      'New order applied to the website.',
      'Block-based layout for each project.',
      'Preview for desktop and phone.',
      'Publishing the changes.',
      'Final result on the website.',
    ],
    notas: [
      'Pages rendered on the server with Astro, and every photo in four sizes to match the screen.',
      'Each section keeps its own order, with version control and a record of every change.',
      'Every project has its own address; if it changes, the old one redirects to the new one.',
      'Six block types to combine: text, heading, image, text with image, gallery and contact.',
      'The preview uses the same templates as the public website.',
      'The draft and the published version are stored separately, with a history to recover earlier versions.',
      'Content in Spanish and English, with the same layout in both languages.',
    ],
    tecnica: [
      ['Web', 'Astro and Vue, with the public side rendered on the server'],
      ['API', 'Java 21 and Spring Boot 4, as a modular monolith'],
      ['Data', 'PostgreSQL and Flyway, with drafts, published versions and history'],
      ['Images', 'Four size variants and storage on Cloudflare R2'],
      ['Access', 'Two roles, database-backed sessions and CSRF protection'],
      ['Testing', 'Over 150 cases across the website and the API, and architecture rules checked on every change'],
    ],
    proposito: 'End-to-end development of the public website, the content manager and the API.',
    pila: 'Project in its visual redesign phase.',
    ejemplo: 'Real screenshots in Spanish, with the studio\'s photographs and sample names.',
  },
  nido: {
    linea: 'Homes for sale and rent all over Cuba',
    pista: 'Scroll to see the website',
    pantallas:
      'Screens of the Nido website: the home page, with the search box where "Havana" is typed; the results, with the homes as cards and their prices on a map of Havana; on those results the neighborhoods of Vedado and Miramar are chosen, the map draws their limits and in the filters panel three bedrooms or more, backup power and cistern are ticked, leaving two homes; the page for one apartment, with its photos, the price in dollars and in Cuban pesos, its details and the button to get in touch; and the phone version.',
    frases: [
      'Search by province, municipality or neighborhood.',
      'Results placed on the map.',
      'Neighborhood selection, with boundaries on the map.',
      'Filters tailored to housing in Cuba.',
      'Full details for every property.',
      'Interface adapted to the phone.',
    ],
    notas: [
      'Search that handles typos and accents, powered by PostgreSQL.',
      'The map loads the properties in the visible area and updates as it moves.',
      '480 area boundaries across Cuba, with OpenStreetMap data.',
      'Areas, price, bedrooms and features live in the URL, so every search is a shareable link.',
      'Each photo is processed in the background to AVIF and WebP, in four sizes.',
      'Each page has a JavaScript budget, checked in continuous integration.',
    ],
    tecnica: [
      ['Web', 'Next.js 16 and React 19, with ISR, hreflang and structured data'],
      ['API', 'NestJS, with 18 hexagonal modules and an OpenAPI contract'],
      ['Data', 'PostgreSQL 17 and Prisma, with search and the photo queue in the same database'],
      ['Tests', 'Over 1,100 cases, and migrations verified on PostgreSQL with every change'],
      ['Operations', 'Railway and Cloudflare, with encrypted daily backups on Backblaze B2'],
    ],
    desarrollo: 'End-to-end design and development of the website, the API and the database.',
    pila: 'In production, with more than 2,400 properties for sale across Cuba.',
    sitio: 'https://nidocuba.com/en',
    visitar: 'Visit nidocuba.com',
    /* los textos de la versión inglesa de nidocuba.com; las zonas, como las escribe ella */
    web: {
      habana: 'Havana',
      lema: ['Your home in Cuba', 'starts here'],
      sublema: ['Houses and apartments for', 'sale and rent across Cuba.'],
      verTodo: 'See all',
      comprar: 'Buy',
      alquilar: 'Rent',
      cercaDeMi: 'Near me',
      buscarMapa: 'Search on the map',
      donde: 'Where do you want to live? Neighborhood, town or province',
      dondeCorto: 'Where do you want to live?',
      municipio: 'Town or neighborhood',
      tipos: 'All types',
      buscar: 'Search',
      sugerencias: [
        ['Havana', 'Province'],
        ['Old Havana', 'Havana'],
        ['La Habana del Este', 'Havana'],
      ],
      cuantas: '9 houses and apartments for sale in Havana',
      relevancia: 'Relevance',
      particular: 'Private seller',
      anuncios: [
        { titulo: 'Apartment with balcony', zona: 'Vedado, Havana', datos: '3 bd, 2 ba, 96 m²' },
        { titulo: 'High-ceiling house', zona: 'Miramar, Havana', datos: '2 bd, 1 ba, 78 m²' },
        { titulo: 'Second-floor apartment', zona: 'Cerro, Havana', datos: '2 bd, 1 ba, 64 m²' },
        { titulo: 'Corner apartment', zona: 'Miramar, Havana', datos: '3 bd, 1 ba, 110 m²' },
        { titulo: 'Apartment over the street', zona: 'Vedado, Havana', datos: '2 bd, 2 ba, 105 m²' },
      ],
      lugares: { cuba: 'Cuba', habana: 'Havana' },
      migas: ['For sale', 'Havana', 'Vedado'],
      verFotos: 'See all 12 photos',
      guardar: 'Save',
      compartir: 'Share',
      verMapa: 'See on map',
      cambio: "≈ 40,740,000 CUP, today's informal rate 970",
      casaDatos: ['3 bedrooms', '2 bathrooms', '96 m²', 'Floor 2'],
      anuncia: 'Advertises on Nido',
      entrarContactar: 'Sign in to get in touch',
      sinCuenta: 'No account yet?',
      creala: 'Create one for free',
      inmobiliarias: 'Agencies',
      blog: 'Blog',
      tipoPropiedad: 'Property type',
      precio: 'Price',
      filtros: 'Filters',
      publicar: 'List for free',
      entrar: 'Sign in',
      enVenta: '9 for sale in Havana',
      botonMapa: 'Show map',
      contactar: 'Contact',
      vedado: { nombre: 'Vedado', zona: 'Plaza de la Revolución, Havana' },
      miramar: { nombre: 'Miramar', zona: 'Playa, Havana' },
      cuantasVedado: '2 houses and apartments for sale in Vedado',
      cuantasBarrios: '4 houses and apartments for sale in Vedado and Miramar',
      cuantasFiltradas: '2 houses and apartments for sale in Vedado and Miramar',
      cuantasCorto: '2 for sale in Vedado and Miramar',
      dosBarrios: 'Vedado and Miramar',
      anadeOtro: 'Add another place',
      otras: 'Other features',
      habitaciones: 'Bedrooms',
      banos: 'Bathrooms',
      cualquiera: 'Any',
      rasgos: ['Backup power', 'Priority circuit', 'City gas', 'Cistern', 'Pool', 'Garage', 'Buildable roof', 'Furnished'],
      restablecer: 'Reset',
      aplicar: 'Apply',
      limpiar: 'Clear',
    },
  },
  timegen: {
    nombre: 'TimeGen and Inure',
    linea: 'GPS time tracking and invoicing, for a Norwegian company',
    pista: 'Scroll to see the apps',
    pantallas:
      'TimeGen screens on the phone: the dashboard; the clock-in sheet, with a map where the location dot moves to the work site and the button to start working turns on; the dashboard once clocked in, where the clock runs from 08:00 to 16:30, the hours of work climb to 8.0 and the sheet is finished; and the list of activities, with the clock-out on top. Then the Inure screens: the sales and invoices dashboard and the operations menu.',
    frases: ['Location-based clock-in.', 'Working day tracking.', 'Complete clock-in history.', 'Sales and invoice management.'],
    notas: [
      'Clock-in is enabled within the work site radius, with geofencing.',
      'Work and break hours recorded per project.',
      "Every clock-in and clock-out goes into the history, in each user's language.",
      'Inure: sales, invoices, expenses, items and contacts in a second app.',
    ],
    desarrollo: 'Development of both mobile apps, from the initial architecture to store release.',
    periodo: 'Project carried out between 2023 and 2025.',
    tecnica: [
      ['TimeGen', 'Flutter for iOS and Android: GPS clock-in with geofencing, tasks, incidents and safety'],
      ['Inure', 'Sales, invoices, expenses, items and contacts'],
      ['Backend', 'Recovery of a Java and Spring Boot system: diagnosis, updated dependencies and data migration'],
      ['Team', 'Mobile lead and technical guide for a second developer'],
    ],
    ejemplo: 'Screens recreated with sample data.',
    tiendas: [
      ['TimeGen on the App Store', 'https://apps.apple.com/us/app/timegen-gps-time-clock/id6479860764'],
      ['Inure on the App Store', 'https://apps.apple.com/us/app/inure/id6757167097'],
    ],
    app: {
      activos: 'Active',
      archivados: 'Archived',
      proyecto: 'Main Street renovation',
      otroProyecto: 'Alba building cleaning',
      notas: 'Add notes',
      trabajando: 'Currently working',
      horas: 'hours of work',
      descanso: 'hours of rest',
      ubicacion: '18 Main Street',
      descansar: 'Take a break',
      finalizar: 'Finish sheet',
      tareas: 'Tasks',
      sinTareas: 'No assigned tasks',
      comenzar: 'Start working',
      tablero: 'DASHBOARD',
      actividades: 'ACTIVITIES',
      entrada: 'You clocked in to project',
      salida: 'You clocked out of project',
      ahora: 'a moment ago',
      cuando: ['8 hours ago', 'a day ago', 'a day ago', '4 days ago', '4 days ago', '8 days ago'],
    },
  },
  contacto: {
    nombre: 'Experience and contact',
    pista: 'Scroll to climb',
    /* la universidad y el título, como los nombra el CV en inglés */
    etapas: [
      {
        nombre: 'Universidad de las Ciencias Informáticas',
        cargo: 'Degree in Computer Science Engineering, 2019 to 2024',
        frase: 'Thesis: modules for the Akademos academic platform, with Flutter on the client and Go on the backend.',
      },
      {
        nombre: 'Inure',
        cargo: 'Software developer and mobile lead, from 2023 to December 2025',
        frase: 'Development of two apps from the ground up: TimeGen, for GPS time tracking, and Inure, for invoicing. Recovery and upgrade of a legacy Java and Spring Boot backend.',
      },
      {
        nombre: 'Nova Luxury Rental',
        cargo: 'Mobile developer, since September 2025',
        frase: 'Lead developer of Nuxxo for iOS and Android: bookings, Stripe payments, real-time chat and fleet management. Released in April 2026, with a 5.0 rating on the App Store.',
      },
      {
        nombre: 'Nido, ACM Platform and Infraestudio',
        cargo: 'Own products and client projects',
        frase: 'End-to-end development of Nido, a real estate portal in production with over 2,400 properties; ACM Platform, a real estate valuation tool; and Infraestudio, a website and content manager for an architecture studio.',
      },
    ],
    pregunta: 'Available for new opportunities',
    busco: 'Web, backend and mobile development, working remotely from Matanzas, Cuba.',
    copiar: 'Copy email',
    copiado: 'Email copied',
    seleccionado: 'Email selected',
    noCopiado: 'Could not copy. The email is selected.',
  },
};

export const carrete: Readonly<Record<Lang, CarreteContent>> = { es, en };
