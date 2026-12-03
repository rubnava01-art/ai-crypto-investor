/** Novedades del sistema: noticias de actualización de la plataforma que
 * viajan DENTRO del frontend publicado, sin credenciales, sin endpoint
 * nuevo y sin tocar el flujo de posts del administrador.
 *
 * Cómo se publica una novedad nueva: se agrega una entrada a este arreglo
 * y se incluye este archivo en el manifiesto del push, cuando el dueño
 * aprueba la publicación. Hasta entonces, la novedad NO existe en vivo.
 *
 * Reglas:
 * - Solo avances reales y verificados de la app. Nunca contenido inventado.
 * - El contenido de cada entrada queda en español por diseño, igual que el
 *   contenido que escriben los usuarios. Solo la etiqueta
 *   ("Actualización de la plataforma") se traduce (t.inicio.systemNews).
 * - Las tarjetas del sistema NUNCA se atribuyen al administrador ni al
 *   dueño: no llevan autor, ni comentarios, ni botones de editar/borrar.
 * - Si el arreglo está vacío, Inicio no muestra ninguna sección del sistema
 *   (sin texto de relleno, sin entrada inventada).
 */

export type NovedadSistema = {
  /** Fecha ISO de la publicación (AAAA-MM-DD). */
  date: string;
  title: string;
  body: string;
};

export const novedadesSistema: NovedadSistema[] = [
  {
    date: "2026-12-03",
    title: "Mejoras diarias del 3 de diciembre: Referidos y CRM más rápidos y búsqueda en Facturas guardadas",
    body: "Publicado el 3 de diciembre: tres mejoras del día — en velocidad, la lista de referidos de cada campaña ahora se guarda en caché 60 segundos y carga más rápido al navegar, con invalidación inmediata al registrar un referido o cambiar su estado; en CRM, el filtro por etiqueta y la lista de etiquetas ya no se recalculan en cada render; y en Facturas, las facturas guardadas ya se pueden buscar por cliente o número, con contador de visibles sobre total y mensaje propio cuando la búsqueda no coincide. Solo velocidad e interfaz, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-12-01",
    title: "Mejoras diarias del 1 de diciembre: tareas de Desarrollo más rápidas y filtro de Talento memorizado",
    body: "Publicado el 1 de diciembre: dos mejoras del día — en velocidad, la lista de tareas de cada proyecto de Desarrollo de marca ahora lleva caché de 60 segundos y carga más rápido al navegar, con invalidación inmediata al crear, editar o borrar una tarea; y en Talento humano, el filtro de empleados ya no se recalcula en cada render. Solo velocidad, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-12-02",
    title: "Login rediseñado y arranque más rápido: la plataforma abre antes y se ve más profesional",
    body: "Publicado el 2 de diciembre: el inicio de sesión tiene un diseño nuevo — fondo oscuro con acento esmeralda, una sola entrada rápida y el formulario visible desde el primer momento, sin la espera de antes; además, entrar ya no exige 12 caracteres, solo el registro. La plataforma también arranca antes: la página muestra contenido desde el inicio aunque el servidor esté dormido, reintenta sin recargar todo y el chequeo de salud del servidor es más ligero; en el panel principal, las tarjetas muestran esqueletos con la forma real del contenido mientras cargan, en vez de confundir carga con vacío. Solo presentación y velocidad, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-12-02",
    title: "Mejoras diarias del 2 de diciembre: Referidos más rápido con filtro y búsqueda en Academia",
    body: "Publicado el 2 de diciembre: tres mejoras del día — en velocidad, la lista de campañas de Referidos ahora se guarda en caché 60 segundos y carga más rápido al navegar, con invalidación inmediata al crear, editar o cambiar el estado de una campaña o de un referido, porque ambas cambian los conteos; en Referidos, nuevo filtro por estado de campaña (Activa, Pausada, Terminada o Todas) con contador de visibles sobre total y mensaje propio cuando el filtro no coincide; y en Estudiar, el catálogo de Academia ya tiene búsqueda por título o descripción, con contador de visibles sobre total. Solo velocidad e interfaz, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-30",
    title: "Rutas de aprendizaje en Estudiar: tres caminos paso a paso y uno en preparación",
    body: "Estudiar tiene una sección nueva, Rutas: tres caminos ordenados — Emprendedor digital desde cero, Inversor en cripto y Creador de contenido con IA — con pasos que enlazan manuales, clases, juego y herramientas reales de la plataforma, cada uno con su proyecto final y tu progreso guardado en el navegador. Si no sabes por dónde empezar, un ayudante de tres preguntas te recomienda una ruta. Una cuarta ruta, Agentes de IA con MCP, está en preparación y se muestra sin fecha. Solo contenido educativo, sin tocar planes, trading real ni pagos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-30",
    title: "Nueva herramienta de Envíos internacionales (simulación): compara Wise, Remitly y USDC → Bitso → SPEI",
    body: "Publicado el 30 de noviembre: nueva herramienta pública en /herramientas/envios — compara vías de envío de EE. UU. a México con cifras de ejemplo: Wise, Remitly y USDC → Bitso → SPEI, con guía paso a paso y un formulario de seguimiento simulado. Es solo una simulación: no mueve dinero real, no da cotizaciones en vivo y no pide datos bancarios. El plan que la incluirá lo decide Rubén. Solo presentación y simulación, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-30",
    title: "Mejoras diarias 27–30 de noviembre: listas más rápidas y contadores visibles",
    body: "Publicado el 30 de noviembre: las listas que más se consultan ahora se guardan 60 segundos en tu navegador y ya no se vuelven a pedir al cambiar de sección — Desarrollo de marca, CRM, Correos, Control de usuarios y los agregados de Inteligencia; además, Videos, Facturas guardadas y el Ajustador muestran cuántos elementos ves del total, Manuales cuenta sus 4 manuales y Tendencias marca cuántas búsquedas recientes tienes, y en Control de usuarios ya se puede mostrar u ocultar la clave al escribirla. Solo velocidad e interfaz, sin tocar usuarios, trading real ni pagos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-30",
    title: "Herramientas con preguntas frecuentes para buscadores",
    body: "Publicado el 30 de noviembre: la página pública de Herramientas ahora incluye las preguntas frecuentes de las 26 herramientas en formato para buscadores (FAQPage), así cada herramienta explica qué hace y qué cubre. Los títulos y descripciones por herramienta quedan guardados para las futuras páginas de cada herramienta; hoy no hay páginas por herramienta y sus enlaces siguen sin existir a propósito. Solo SEO y contenido, sin tocar usuarios, trading real ni pagos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-26",
    title: "Chat del Asistente: responde aunque el servidor esté dormido, sin preguntas predeterminadas, con más memoria y menos tokens",
    body: "Publicado el 26 de noviembre: el chat del Asistente ya no se queda sin responder cuando el servidor está dormido — ahora espera hasta 90 segundos y avisa 'Despertando el servidor…' mientras despierta, con un reintento; si tu sesión expiró, lo dice en el propio chat con enlace para volver a entrar, en vez de sacarte de golpe. Además, el chat ya no muestra preguntas predeterminadas: abre limpio, más grande y con más espacio, y recuerda los últimos 12 turnos con el tema de la conversación, así que si preguntas por un plan y luego dices '¿y el de Crecimiento?', responde Crecimiento $49. Las noticias ahora llegan de Google News con fecha y fuente visible, y el Asistente puede listar tus notas y tareas, explicar las herramientas de Estudiar y calcular la rentabilidad con tus números, confirmando antes de crear nada. Cada mensaje gasta entre un 35% y un 64% menos que antes. Solo chat y ayuda, sin tocar usuarios, trading real ni pagos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-26",
    title: "Asistente práctico: Internet real, memoria de conversación y límites visibles",
    body: "Publicado el 26 de noviembre: el Asistente ya no es solo un chat — ahora consulta Internet de verdad (noticias con fecha, búsquedas y precios de CoinGecko cuando la caché está vacía) y siempre muestra su fuente; recuerda los últimos turnos de la conversación, así que puedes decirle 'cámbiala a las 11:00' y mueve la cita que acabas de crear; y conoce los precios de los planes en vivo, así que '¿cuánto vale el plan Esencial?' responde $19 y no el precio del bitcoin. En Inicio, Estudiar, Crear, Invertir, Planes y Negocio, el chat muestra cuántos mensajes te quedan según tu plan, guarda el historial al cerrar el panel, confirma antes de crear citas y enlaza al módulo donde quedó cada cosa creada; las señales de demostración ahora dicen claramente que son simuladas y el panel de Invertir se llama 'Explicador de señales'. Solo chat y ayuda, sin tocar usuarios, trading real ni pagos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-26",
    title: "Seguridad, accesibilidad y mejoras de uso en toda la plataforma",
    body: "Publicado el 26 de noviembre: un paquete grande de mejoras en toda la plataforma — en Inicio, Estudiar y Crear, la página principal ahora se genera en el servidor (carga más rápida y visible para buscadores), las herramientas de Clases se ven en una rejilla nueva y el buscador con Ctrl+K encuentra módulos y herramientas; en planes, la página de precios es pública y se puede consultar sin cuenta; en Invertir, las señales de demostración ahora dicen claramente que son datos simulados; en CRM, Facturas, Riesgos, Planillas y Talento humano, más orden y estados claros (etapas y recordatorios en CRM, numeración y PDF con marca en Facturas, matriz de riesgos); en Correos, avisos de fin de prueba y bandeja de contacto; en Control de usuarios, verificación de correo, doble factor para administradores y límites de inicio de sesión; en Terminal, el panel ya muestra el menú real de módulos sin desincronizarse; y en toda la plataforma, mejor contraste y navegación por teclado, botones táctiles de 44 px en móvil y mensajes claros cuando el servidor está despertando. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-25",
    title: "Mejora de interfaz: estados de carga, vacíos claros y mejor uso en móvil",
    body: "Publicado el 25 de noviembre: mejora visual y de uso en toda la plataforma — en Inicio, Estudiar y Crear, los estados de carga ahora muestran esqueletos con la forma real del contenido en vez de texto plano, y los estados vacíos explican qué falta y qué hacer; en Gestión (CRM, Facturas, Inventario, Riesgos, Planillas y Talento humano) y en Correos e Invertir, los botones y tarjetas se adaptan mejor al móvil (390 px), con áreas táctiles de 44 px y cabeceras que no se cortan; además, en Inventario se corrigió un error real: un fallo de carga se veía como 'sin artículos' y ahora muestra el error con botón de reintento. Solo presentación y estados, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-25",
    title: "Servicios de diseño y marketing, calculadora de rentabilidad y formulario de contacto",
    body: "Publicado el 25 de noviembre: tres novedades para tu negocio — en la sección Herramientas, una banda de servicios por proyecto (camisetas, material publicitario y marketing digital) sin precio publicado, con «Pide tu cotización» hacia el nuevo formulario de contacto; en Estudiar, la calculadora de rentabilidad: escribe ingresos y costos y ve margen bruto, margen neto, punto de equilibrio y rentabilidad, todo en tu navegador; y en Correos, una bandeja nueva para el administrador con los mensajes que llegan del formulario. Los precios de los servicios siguen sin publicarse: cada proyecto se cotiza. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-25",
    title: "Mejoras diarias: caché en Inventario y contadores visibles/total en Clases y Control de usuarios",
    body: "Publicado el 25 de noviembre: tres mejoras del día — en velocidad, la lista de Inventario ahora se guarda en caché 60 segundos y carga más rápido al navegar, con invalidación inmediata al crear, editar o borrar; en Estudiar, con búsqueda activa cada sección de Clases muestra cuántas clases coinciden (visibles / total); y en Control de usuarios, con búsqueda o filtro de rol aparece el contador de visibles / total junto al badge 'Solo admin'. Solo presentación y caché, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-25",
    title: "Entrada de prueba rápida más veloz: warm-up, caché y una sola llamada al mercado",
    body: "Publicado el 25 de noviembre: la entrada de invitado 'Probar sin registro' en Inicio quedó más rápida — al abrirla, el servidor ya calienta los indicadores y el mercado público responde en una sola llamada, así el primer invitado ve los precios y las herramientas de Estudiar sin la espera larga de antes; la sesión de invitado sigue siendo de 15 minutos, con pregunta de seguridad y sin guardar nada hasta registrarse. Solo velocidad en la entrada, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-24",
    title: "Nueva sección pública Herramientas: 25 herramientas reales con sus precios",
    body: "Publicado el 24 de noviembre: nueva sección pública Herramientas — 25 herramientas reales de la plataforma en cuatro grupos (Invierte, Aprende, Crea y Gestiona), con buscador y filtro; cada tarjeta dice en qué plan va incluida (Esencial $19, Crecimiento $49 o Negocio Total $99 al mes, 14 días gratis) y qué hace, con sus límites honestos. La sección también aparece en Inicio y está enlazada desde Planes, y el gancho libre (calculadora y educación Bitcoin) ahora lleva bien al invitado hasta Estudiar sin perderlo en el login. Solo presentación y enlaces, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-24",
    title: "Chat más potente y preciso, con la biblioteca de Estudiar y un login más claro",
    body: "Publicado el 24 de noviembre: el Asistente ahora responde con más potencia y precisión — ordena las respuestas por relevancia y confianza, dice siempre su fuente y su fecha, y cuando una pregunta es ambigua pregunta antes de adivinar en vez de suponer; las ventas que reporta son solo las pagadas. Además, el chat consulta primero la biblioteca real de Estudiar — guías, clases, videos de YouTube y manuales — y enlaza al recurso exacto, y resume cualquier módulo de la plataforma. En accesos, el login quedó más claro: validación temprana, errores precisos según el caso y menos viajes al servidor. Solo chat y entrada, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-24",
    title: "Mejoras diarias: caché en Gestión, contador filtrado en Riesgos y acceso directo en el login",
    body: "Publicado el 24 de noviembre: tres mejoras del día — en velocidad, las listas de Talento humano, Gestión de Riesgos y Planillas ahora se guardan en caché 60 segundos y cargan más rápido al navegar, con invalidación inmediata al crear o borrar; en Gestión de Riesgos, el contador muestra cuántos riesgos coinciden con el filtro (visibles / total) y el mensaje de vacío distingue entre no tener riesgos y no haber coincidencias; y en accesos, al abrir el login el cursor ya cae directo en el campo de usuario. Solo presentación y caché, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "Prueba sin registro, calculadora mejorada y módulos por categoría",
    body: "Publicado el 23 de noviembre: ya puedes probar la plataforma sin crear cuenta — botón 'Probar sin registro' en Inicio: entra como invitado con una sesión corta y prueba el Asistente con Internet, la calculadora de interés compuesto, el conversor de bitcoin, la gráfica y las guías de Estudiar, con invitaciones a registrarte para guardar tu progreso. Además, la página principal estrena título directo de beneficio con el aviso de simulación educativa visible y una sección de Seguridad y Transparencia con datos reales; la calculadora ahora tiene deslizadores, gráfica anual con tooltip y comparación con y sin aportes; los módulos van agrupados en cuatro categorías (Simulación de Inversión, Academia, Contenido y Gestión) con buscador; y la web carga con un aviso amable mientras despierta el servidor. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "Seguridad: las lecturas de Negocio y Crear ya respetan el perfil de cada usuario",
    body: "Publicado el 23 de noviembre: refuerzo de seguridad — las lecturas de Negocio (notas y tareas), Marketing (campañas), Contenido (ideas y calendario), Referidos, Desarrollo y Recomendaciones ahora exigen el módulo que les toca, así que el rol prueba recibe 403 también en lectura y el cliente vinculado solo ve inicio, portal y perfil, como ya pasaba en los módulos que ya estaban cerrados. Además, el Asistente con Internet ahora valida el destino antes de traer una página (mismo control que el Auditor), con tope de tamaño y redirecciones revalidadas. Solo seguridad, sin cambiar funciones. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "CRM rediseñado: el día paso a paso y los números de la empresa",
    body: "Publicado el 23 de noviembre: el Gestor de Clientes estrena un panel nuevo — arriba, buscador de cliente, doble reloj (Los Ángeles y UTC) y botón para agregar contacto; debajo, 'El día, paso a paso' con cuatro tarjetas numeradas (nuevos contactos, en gestión, seguimiento y citas de hoy) con su mini-gráfica de 7 días y la leyenda con los estados reales del CRM; y 'Los números de la empresa' con contactos nuevos hoy, citas de hoy, ventas de hoy y de la semana desde las facturas pagadas, por cobrar y clientes. Solo datos reales de la plataforma, con vacíos honestos cuando aún no hay nada; lo que no tiene fuente real (llamadas, envíos, pasarela) simplemente no aparece. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "Chat más rápido: respuestas de Internet en paralelo y sin esperas",
    body: "Publicado el 23 de noviembre: el Asistente ahora responde mucho más rápido — las consultas de Internet se hacen en paralelo en vez de una por una, con un presupuesto máximo de 5 segundos en vez de 10; las preguntas con respuesta en la plataforma (como el precio del bitcoin) ya no salen a Internet y se contestan al instante; y los saludos y mensajes sin respuesta caen de inmediato a la bandeja de enseñanza. Además, el perfil y los permisos se cargan una sola vez por sesión en vez de pedirlos en cada página, y el historial del chat ya no se vuelve a dibujar entero al escribir. Mismo Asistente, mismas respuestas, solo más rápido y más claro. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "Chat con Internet, interfaz por perfil y visuales estilo Semrush",
    body: "Publicado el 23 de noviembre: el Asistente ahora consulta Internet (sin clave) y responde con fuente y fecha, además de guiar paso a paso por cada módulo — crear facturas, invitar clientes, crear citas y más — y de guardar las preguntas sin respuesta en una bandeja para que el admin les enseñe la respuesta, así el chat mejora solo. Además, cada perfil tiene ahora su propia interfaz: el rol prueba queda en demo sin Invertir ni datos reales, el cliente vinculado ve solo su portal, y nada se cruza entre clientes e inversión. Y la interfaz estrena visuales estilo Semrush: tarjetas de métricas y gráficas limpias en Inicio, Invertir, Análisis de datos y Auditor, con datos reales de la plataforma. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "Seguridad: el chat ya no mezcla datos entre clientes y el cierre de sesión borra todo",
    body: "Publicado el 23 de noviembre: refuerzo de seguridad en toda la plataforma — el Asistente ya no permite que un cliente vinculado consulte contactos, facturas ni citas de otros clientes; el inicio de sesión y el registro ya no revelan si una cuenta existe; hay límites de velocidad en el chat, los comentarios y el cambio de clave; y al cerrar sesión se borra el token, los borradores con datos personales y las cachés, para que ningún dato del usuario anterior sobreviva al siguiente. Solo seguridad, sin cambiar funciones. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-23",
    title: "Mejoras diarias: caché en Correos, contador filtrado en el CRM y limpieza de caché al cambiar de sesión",
    body: "Publicado el 23 de noviembre: tres mejoras del día — en velocidad, las plantillas de Correos ahora se guardan en caché 60 segundos y cargan más rápido al navegar, con invalidación inmediata al crear o borrar; en el Gestor de Clientes, el contador muestra cuántos contactos coinciden con el filtro por etiqueta (visibles / total), como ya se hacía en Talento humano y Planillas; y en accesos, al cambiar de sesión (inicio, cierre o sesión expirada) se vacía la caché de catálogos para que ningún dato del usuario anterior sobreviva al siguiente. Solo presentación y caché, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-22",
    title: "Asistente: chat que ejecuta tareas de la plataforma y análisis con datos reales",
    body: "Publicado el 22 de noviembre: nuevo Asistente en la web, con botón flotante y vista propia, que entiende órdenes en español y ejecuta tareas sin salir del chat — en Negocio crea notas y tareas, en Crear prepara borradores de contenido, en Estudiar lista las clases, en Invertir consulta precios y señales y hace análisis de mercado con los indicadores reales, además de citas, facturas y contactos. Funciona con reglas, sin IA externa, y solo con datos reales de la plataforma, sin inventar cifras. El rol prueba solo consulta y analiza; las acciones las hace el admin. El chat no toca usuarios, claves, roles ni trading real, que sigue manual y en simulación. La interfaz también se renovó: más profundidad de color, tarjetas con efecto cristal y mejor jerarquía en móvil y escritorio. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-22",
    title: "Mejoras diarias: búsqueda en Clases, contador filtrado en Planillas y caché en Facturas",
    body: "Publicado el 22 de noviembre: tres mejoras del día — en Estudiar, las clases (grabadas y en vivo) ya se pueden buscar por título o descripción, como ya se hacía con los videos, y el mensaje de vacío distingue entre no tener clases y no haber coincidencias; en Planillas, el contador muestra cuántas planillas coinciden con el periodo o el estado (visibles / total) y el mensaje de vacío distingue entre no tener planillas y no haber coincidencias; y en velocidad, la lista de facturas guardadas ahora se guarda en caché 60 segundos y carga más rápido al navegar, con invalidación inmediata al crear, cambiar estado o borrar. Solo presentación y caché, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-21",
    title: "Claves y usuarios: cambio de clave arreglado, cambio propio en Mi perfil y renombrar usuarios",
    body: "Publicado el 21 de noviembre: el cambio de clave en Control de usuarios fallaba — el formulario aceptaba claves de 4 caracteres pero el sistema exige 12, así que ahora pide 12 desde el principio y avisa claro si la clave es corta. Además, cada usuario ya puede cambiar su propia clave desde Mi perfil con su clave actual, el admin puede corregir el nombre de un usuario, y si te cambias tu propia clave o tu propio nombre, la sesión se cierra y vuelves a entrar con el dato nuevo. Todo con pruebas nuevas (463 en verde). Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-21",
    title: "Mejoras diarias: tendencias en caché, contador filtrado en Talento y búsqueda en Control de usuarios",
    body: "Publicado el 21 de noviembre: tres mejoras del día — en velocidad, las notas de tendencias de Crear ahora se guardan en caché 60 segundos y cargan más rápido al navegar; en Talento humano, el contador muestra cuántos empleados coinciden con la búsqueda o el filtro (visibles / total) y el mensaje de vacío distingue entre no tener empleados y no haber coincidencias; y en Control de usuarios, una búsqueda por nombre de usuario junto al filtro por rol para encontrar cuentas más rápido. Solo presentación y filtros, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-20",
    title: "Mejoras diarias: filtro por probabilidad en Riesgos, filtro por etiqueta en Clientes y caché en plantillas de contenido",
    body: "Publicado el 20 de noviembre: tres mejoras del día — en Gestión de Riesgos, un filtro por probabilidad (Alta, Media, Baja) junto al de estado para encontrar riesgos más rápido; en Gestor de Clientes, un filtro por etiqueta con las etiquetas ya registradas; y en velocidad, las plantillas de contenido ahora se guardan en caché 60 segundos y cargan más rápido. Solo presentación y filtros, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-19",
    title: "Mejoras diarias: caché en Correos, 'Solo stock bajo' en Inventario y filtro en Control de usuarios",
    body: "Publicado el 19 de noviembre: tres mejoras del día — en Correos, las plantillas ahora se guardan en caché 60 segundos y cargan más rápido; en Inventario, una casilla 'Solo stock bajo' junto al buscador muestra de un vistazo qué artículos necesitan reposición; y en Control de usuarios, un filtro por rol y estado (Todos, Pendientes, Prueba, Administrador, Super admin) para encontrar cuentas más rápido. Solo presentación, sin tocar permisos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-18",
    title: "Desarrollo de marca: nueva sub-pestaña en Negocio > Marketing con el Test de Marca",
    body: "Publicado el 18 de noviembre: dentro de Negocio, el área de Marketing ahora tiene una sexta sub-pestaña, Desarrollo de marca, con el Test exprés para Brief de Marca como herramienta para analizar la marca de una empresa — se elige un cliente del CRM, se responden las 8 preguntas con su ayuda 'Qué buscamos', se ve el progreso X de 8 y una tarjeta 'Análisis de la marca' con la personalidad, el cliente ideal y los valores. Usa los mismos datos del brief que ya estaba en Content Engine y en el Portal cliente, sin duplicar nada. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-18",
    title: "Interfaz renovada de Inicio a Negocios: una mejora por segmento, filtros nuevos y portal más seguro",
    body: "Publicado el 18 de noviembre: interfaz renovada en toda la plataforma, una mejora visible por segmento de Inicio a Negocios — en Inicio las novedades del sistema ya no se mezclan con los posts del admin; en Invertir los encabezados son más grandes y claros; en Estudiar la barra es más compacta y los videos educativos cargan más rápido con caché; en Crear el flujo es ahora 1-2-3 clicable; en Negocio las pestañas tienen un color por nivel y el Brief de Marca muestra su estado; las secciones vacías ahora muestran un botón de acción; y la navegación móvil va detrás de un botón Menú. Además, los clientes ya pueden reservar citas desde su portal, Inteligencia de negocio es solo para administradores, y el portal quedó más seguro: un cliente vinculado ya no puede leer datos de otros clientes. Hoy también llegaron filtros por estado en Facturas y Planillas. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-17",
    title: "Brief de Marca: test exprés de 8 preguntas en Content Engine y Portal cliente",
    body: "Publicado el 17 de noviembre: dentro de Negocio, el área de Marketing ahora tiene el Test exprés para Brief de Marca — 8 preguntas con su ayuda 'Qué buscamos' para entender el propósito, la personalidad, el cliente ideal, los competidores, los valores, los objetivos, las referencias visuales y los retos de cada marca. El cliente responde su propio brief en el Portal cliente y el admin lo ve en Content Engine, donde las respuestas de personalidad, cliente ideal y valores aparecen como contexto visible en el generador de copies. Todas las respuestas empiezan vacías. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-17",
    title: "Negocio > Marketing: Citas, Portal cliente, Contenido e Inteligencia",
    body: "Publicado el 17 de noviembre: dentro de Negocio, el área de Marketing ahora tiene cuatro módulos nuevos — Citas con calendario mes/semana/lista y estados pendiente, confirmada, completada o cancelada; Portal cliente, donde cada cliente ve solo sus propias campañas, facturas, tareas y citas; Content Engine con banco de ideas, calendario de contenido y plantillas por reglas (etiquetadas como plantillas, no como IA); e Inteligencia de negocio con ventas de facturas pagadas, publicidad, clientes, costos registrados a mano y rentabilidad. Todas las listas empiezan vacías y solo muestran datos reales. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-17",
    title: "Mi perfil nuevo: avatar con anillo, código QR, Mi negocio y barra inferior",
    body: "Publicado el 17 de noviembre: la página Mi perfil ahora tiene diseño estilo tarjeta — avatar grande con anillo e insignia de rol real, estadísticas reales de contactos, clientes y referidos, botones para compartir la tarjeta y ver su código QR, tarjeta Mi negocio con habilidades editables, Invitar y acceso directo a Crear, y barra inferior flotante con el asistente de IA en el centro. La bio, la ubicación, el negocio y las habilidades empiezan vacíos y se llenan en Editar perfil. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-17",
    title: "Estudiar carga más rápido, filtro nuevo en Talento y registro más claro",
    body: "Publicado el 17 de noviembre: en Estudiar, las listas de cursos y clases ahora se cargan más rápido y sin repetir consultas; en Talento humano puedes filtrar al personal por Todos, Activos o Inactivos; y en el registro, el medidor de fortaleza de la contraseña aparece solo al crear la cuenta. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-16",
    title: "Invertir: las señales ahora se leen completamente en español",
    body: "Publicado el 16 de noviembre: en Invertir, las señales ya no se muestran en inglés: ahora dicen Comprar, Vender o Mantener, con su estado en español (Generada, Aprobada, Rechazada, Ejecutada o Expirada). En el servidor, los intervalos de tiempo inválidos como '0m' ahora se rechazan con un error claro en vez de fallar. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-10",
    title: "Flujos, Correos, Acceso y menús más fluidos",
    body: "Publicado el 10 de noviembre: Flujos ya no re-renderiza todo el panel al arrastrar un nodo, con puertos táctiles más grandes para el celular; Correos carga las listas bajo demanda y guarda el borrador aunque expire la sesión; Acceso precarga el reto anti-bots con spinner; y cambiar de módulo ya no recarga el menú completo. En el servidor, la primera petición tras la inactividad ya no falla y Correos tiene límite de 30 por minuto. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-10",
    title: "Usuarios: el panel ya no muestra dos mensajes a la vez al fallar la carga",
    body: "Publicado el 10 de noviembre: si la carga de usuarios falla, el panel de usuarios ahora muestra solo el error con botón de reintentar, sin el mensaje de 'Sin usuarios todavía' a la vez; y /api/system/metrics incluye las 10 rutas con mayor latencia media para ver qué endpoint va lento. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-10",
    title: "Caché de cotizaciones con tope y respaldos verificados",
    body: "Publicado el 10 de noviembre: el caché de cotizaciones ahora tiene tope de 128 entradas por símbolo para no crecer sin límite, y el script de respaldo verifica la integridad del archivo y lo borra si está roto. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-10",
    title: "Invertir: velas e indicadores marcan datos obsoletos",
    body: "Publicado el 10 de noviembre: en Invertir, las velas y los indicadores ahora marcan si los datos están obsoletos, y el panel avisa cuando el precio viene de caché para no operar con datos viejos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-10",
    title: "Invertir: aviso si el precio no carga y paridad de idiomas",
    body: "Publicado el 10 de noviembre: en Invertir, el panel ahora avisa si el precio no carga (con reintento) y limpia el precio al cambiar de símbolo; y un chequeo automático verifica que los textos en español e inglés estén parejos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-10",
    title: "Estudiar: nuevo manual — qué declarar como influencer en EE. UU. (guía FTC)",
    body: "Publicado el 10 de noviembre: en Estudiar, nuevo Manual 4 con la guía de la FTC para influencers en redes sociales, en español e inglés: qué declarar, cómo y cuándo, fiel al documento oficial. Es una página de la plataforma, no un PDF. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-06",
    title: "Planes de suscripción: Esencial $19, Crecimiento $49 y Negocio Total $99",
    body: "Publicado el 6 de noviembre: nuevo módulo Planes en Negocio con los precios de suscripción de Grow Business Platform — Esencial $19, Crecimiento $49 y Negocio Total $99 al mes — y lo que incluye cada uno. Todos los planes incluyen 14 días de prueba gratis. Todavía no hay cobro en línea: la prueba y la suscripción se activan con el administrador. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-06",
    title: "Mejoras del sistema: Terminal, videos, analizadores, Flujos y botón Inicio",
    body: "Publicado el 6 de noviembre: la Terminal ahora guarda historial y suma comandos nuevos; Estudiar tiene reproductor de videos con búsqueda y orden; el Analizador suma revisiones de estructura y un analizador de redes con estimaciones honestas; el Auditor muestra un informe gráfico; nuevo constructor visual Flujos en simulación; y el botón Inicio ya está siempre visible arriba del menú. Cada módulo con fallo muestra su propio error sin tumbar la web. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-06",
    title: "Invertir: el evaluador ya no usa velas obsoletas",
    body: "Publicado el 6 de noviembre: /api/strategy/evaluate ya no genera señales con velas obsoletas — si la última vela cerrada es más vieja que 2 timeframes, responde 503 y no persiste ninguna señal. Antes evaluaba con datos muertos si el escáner llevaba caído. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Tech Pack en Crear: formato de hoja de especificaciones para camisetas",
    body: "Publicado el 5 de noviembre: el generador de mockups de camisetas en Crear ahora tiene el formato Tech Pack — una hoja de especificaciones en blanco con cabecera editable (cliente, diseño, prenda y color), barra TECH PACK, vistas de frente y espalda con guías de colocación, y cinco cajas (FRONT, BACK, RIGHT SLEEVE, LEFT SLEEVE, LABEL) con tamaño de impresión, embellishment, tinta y Pantones con muestras de color; descarga en SVG o PNG. Los campos empiezan vacíos, sin datos de ejemplo. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Auditor estilo Semrush: informe de Salud del sitio por categorías",
    body: "Publicado el 5 de noviembre: el Auditor web ahora informa estilo Semrush — Salud del sitio con el puntaje y el conteo de errores, advertencias y avisos, y las revisiones agrupadas por SEO, Social, Rastreo y Rendimiento, con 4 revisiones nuevas: robots.txt, sitemap.xml, Twitter card y favicon. Es la revisión propia de la app sobre la página, no datos de Semrush ni de Lighthouse. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Terminal de pruebas en Sistema: consola simulada para admin",
    body: "Publicado el 5 de noviembre: nuevo módulo Terminal en Sistema, solo para administradores — una consola de pruebas simulada con comandos seguros (help, status, health, modules, about, date, echo, clear), sin ejecución en el servidor. Los comandos status y health informan con honestidad si la API responde o no. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Login Metro: logo NEST y acceso azul y blanco",
    body: "Publicado el 5 de noviembre: el inicio de sesión ahora lleva el logo NEST en el encabezado y un acceso estilo Metro, plano y en azul fuerte con blanco — fondo azul con mosaicos, tarjeta blanca de esquinas rectas y botón azul. El funcionamiento del login sigue igual y se respeta el movimiento reducido. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Login profesional: animación de entrada más visible y formulario rediseñado",
    body: "Publicado el 5 de noviembre: el inicio de sesión ahora se ve claramente profesional — la animación de entrada sube 24px con un leve zoom en cascada, y el formulario se rediseñó con iconos en los campos, botón para ver la contraseña, botón con degradado y spinner al procesar, y línea de acento esmeralda en la tarjeta. El funcionamiento del login sigue igual y se respeta el movimiento reducido. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Login con intro animado profesional",
    body: "Publicado el 5 de noviembre: el inicio de sesión ahora tiene una entrada animada profesional — la marca, el lema y el formulario entran de forma escalonada con una animación sobria, solo con CSS y respetando el movimiento reducido. El funcionamiento del login sigue igual. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Gestos en Estudiar: desliza entre secciones y manuales",
    body: "Publicado el 5 de noviembre: Estudiar ahora se navega con gestos en el móvil — desliza entre Manuales, Juego, Videos, Academia y Clases, y entre los 3 manuales; el quiz avanza deslizando con barra de progreso, y los botones responden al toque. Cada gesto tiene su alternativa visible y se respeta el movimiento reducido. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Nuevo nombre: Grow Business Platform — gestor de negocios",
    body: "Publicado el 5 de noviembre: la plataforma ahora se llama Grow Business Platform — ya es un gestor de negocios y una mega plataforma: invierte, estudia, crea y gestiona tu negocio en un solo lugar. Solo cambia el nombre: los módulos, las rutas y el funcionamiento siguen iguales. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Ajustador: tablero de mejora continua y videos de YouTube en Estudiar",
    body: "Publicado el 5 de noviembre: nuevo módulo Ajustador en Sistema — tablero con las secciones del menú, su agente optimizador y su última mejora real, más propuestas de mejora (solo admin, empiezan vacías) —; y sección Videos en Estudiar con videos de YouTube agregados por el administrador (empieza vacía, sin videos inventados). Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-05",
    title: "Diaria 5-nov: /api/health informa la base de datos y el Dashboard la muestra",
    body: "Publicado el 5 de noviembre: /api/health ya informa el estado de la base de datos y el Dashboard de Inicio muestra una fila de Base de datos. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-04",
    title: "Análisis personal en Mi perfil: Lean Startup, encuesta de 12 y estrés+enfoque",
    body: "Publicado el 4 de noviembre: sección Análisis personal en Mi perfil con el modelo Lean Startup (crear-medir-aprender), una encuesta rápida de 12 preguntas (fortalezas vs áreas a mejorar) y un autochequeo de estrés y enfoque de 5+5 preguntas, solo en el navegador. El autochequeo es solo reflexión, no un diagnóstico.",
  },
  {
    date: "2026-11-04",
    title: "Juego en Estudiar: bases, estructura y manejo con quiz",
    body: "Publicado el 4 de noviembre: sección Juego en Estudiar con las bases de la plataforma, su estructura en 6 familias y 24 módulos y el manejo de Negocio, más un quiz interactivo de 10 preguntas. Solo funciones reales; la simulación queda intacta.",
  },
  {
    date: "2026-11-04",
    title: "Manuales en Estudiar: manejo general, Invertir (simulación) y Negocio",
    body: "Publicado el 4 de noviembre: tres manuales en Estudiar — manejo general de la plataforma, manejo de Invertir en simulación y manejo de Negocio (Gestor de Clientes, Facturas, Inventario, Talento, Riesgos, Planillas y Análisis) — en español e inglés, con solo funciones reales. Trading real sigue apagado.",
  },
  {
    date: "2026-11-04",
    title: "Gestión de empresa: Talento, Riesgos, Planillas, Gestor de Clientes y Análisis de datos",
    body: "Publicado el 4 de noviembre: tres módulos nuevos en Negocio — Talento humano, Gestión de Riesgos y Planillas (solo registros, sin impuestos ni pagos) —; el CRM ahora es Gestor de Clientes con historial por cliente y asistente por reglas (sin IA); y la herramienta Análisis de datos genera tablas, gráficas y estadísticas desde un texto pegado. Menús más prácticos y lema de mega-plataforma. Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-04",
    title: "Diaria 4-nov: hora del precio en VALIDAR y verificación en un comando",
    body: "Publicado el 4 de noviembre: la pantalla VALIDAR de Invertir ya muestra la hora del precio; nuevo script de verificación diaria (pruebas + frontend en un comando). Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-03",
    title: "SEO básico aplicado (reel Peter Lead)",
    body: "Publicado el 3 de noviembre: robots.txt que no bloquea bots, sitemap con las entradas públicas, títulos y descripción con los servicios de la plataforma, analítica preparada (apagada hasta activar) y verificación de Search Console lista. La página de Google no aplica a la app.",
  },
  {
    date: "2026-11-03",
    title: "Seguridad reforzada, estado persistente y UX reorganizada",
    body: "Publicado el 3 de noviembre: seguridad reforzada (contraseña mínima de 12, datos personales redactados para la demo, sandbox solo en staging, sin siembra de la demo en producción); kill switch, escáner y modo ahora persistentes; navegación reorganizada en 6 familias; y la diaria del 3 (validación del exchange y botón Actualizar con estado de carga). Trading real sigue apagado y las etiquetas de simulación intactas.",
  },
  {
    date: "2026-11-02",
    title: "Avance en Inicio, emociones en Espacio y Espacio más rápido",
    body: "Publicado el 2 de noviembre: Inicio muestra el avance de la plataforma con las novedades fechadas; Espacio suma manejo de emociones (cómo te sientes, intensidad y nota, con historial); Accesos con botones más grandes y accesibles; y Espacio ya no descarga el audio al abrir la página, solo al pulsar Reproducir. Sin cambios en permisos ni en el trading.",
  },
  {
    date: "2026-11-01",
    title: "La plataforma tiene una interfaz más profesional",
    body: "Publicado el 1 de noviembre: nueva interfaz PRO con mejor contraste, botones y campos de 44 px con foco visible, y mejor vista en móvil. Sin cambios en rutas, permisos ni en el trading.",
  },
];

/** Entradas del sistema, de la más reciente a la más antigua. */
export function novedadesOrdenadas(): NovedadSistema[] {
  return [...novedadesSistema].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** La novedad del sistema más reciente, o null si no hay ninguna. */
export function ultimaNovedadSistema(): NovedadSistema | null {
  const ordenadas = novedadesOrdenadas();
  return ordenadas.length > 0 ? ordenadas[0] : null;
}
