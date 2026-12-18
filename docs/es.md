# Rehlko

Generadores Rehlko (ex-Kohler, Oncue): estado, batería, horas de uso

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Rehlko** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e inicie sesión con el correo y la contraseña de su cuenta de Rehlko (la de la app móvil de Rehlko, antes Kohler Oncue). Si quiere, cambie el intervalo de actualización (10 minutos por defecto; la propia nube de Rehlko solo se actualiza cada pocos minutos). El botón **Probar la cuenta de Rehlko** comprueba el inicio de sesión. La integración solo lee datos: nunca arranca ni detiene un generador. La conexión pasa por la nube de Rehlko, así que el generador debe estar en línea en la app de Rehlko.

## Uso

Abra la pestaña **Descubrimiento**: cada generador de su cuenta aparece como un dispositivo. Muestra el estado del motor y la fuente de energía (red o generador), un indicador _En marcha_, la carga (W y %), las tensiones de la batería, la red y el generador, el régimen del motor, la presión de aceite, las temperaturas (en su unidad), las horas de funcionamiento y de marcha, y las fechas de la última marcha, el mantenimiento y la próxima prueba. Un sensor que su modelo no informa queda vacío.

## Escenas y paneles

- **Disparadores**: _Generador arrancado_, _Generador detenido_ y _Fuente de energía cambiada_ (por ejemplo cuando la casa pasa de la red al generador durante un corte). Cada uno puede limitarse a un generador y expone el estado del motor y la fuente de energía como variables.
- **Acción**: _Actualizar un generador_ lo lee al instante y devuelve si está en marcha, el estado del motor y la fuente de energía.
- **Widget**: _Generadores_ muestra el estado del motor y la fuente de energía de cada generador, con un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-rehlko/issues).
