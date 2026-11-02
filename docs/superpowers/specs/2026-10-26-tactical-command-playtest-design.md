# Diseño: del tower defense al ejercicio táctico

## Intención

Responder al playtest haciendo que una persona nueva pueda preparar y dirigir una defensa aérea desde el primer minuto. C2 HELL conserva sus partidas breves y su base de tower defense, y presenta cada decisión como una orden de mando con simbología y terminología NTDS/APP-6.

## Experiencia buscada

1. En preparación, el jugador distribuye defensas y aviones, y puede dejar salidas planificadas antes de iniciar el operativo. Las órdenes que requieran un contacto todavía no detectado se dan durante la operación.
2. Al iniciar, las salidas planificadas se ejecutan y quedan identificadas como tales. La pausa sigue disponible para reaccionar y revisar la situación.
3. Un tutorial breve, integrado en una misión jugable, relaciona símbolos y términos APP-6 con acciones concretas: establecer un piquete radar en un eje, controlar emisiones en otro y colocar defensas según los sectores que cubren. El ritmo debe seguir siendo rápido; no se introduce una simulación detallada de procedimientos reales.
4. La pantalla de mejoras explica que cada rango se compra con puntos de mando. Cada tarjeta diferencia rangos adquiridos, efecto actual, efecto del siguiente rango y coste; nada de esa lista se presenta como adquisición automática.

## Aeronaves españolas

La campaña España/Inglaterra ya adapta el F-16 a F/A-18M Hornet (EF-18M) y el F-15E a Eurofighter Typhoon para el bando español. Se conserva esa separación y se hace visible en el flujo de aprendizaje y en los nombres de las unidades. No se añaden duplicados al catálogo global ni se cambian los aparatos del bando británico.

## Velocidad

La velocidad actual de juego ×1 se percibe demasiado alta. Reducir el ritmo nominal alrededor de un 15 %, manteniendo las opciones ×2 y ×4 como múltiplos relativos de ese nuevo ritmo. La pausa no cambia.

## Alcance y límites

- Mejorar el flujo de preparación, las órdenes aéreas planificadas, la explicación de mejoras y el aprendizaje táctico dentro de la campaña existente.
- Aplicar los nuevos textos a los cinco idiomas disponibles (español, inglés, francés, alemán y portugués), siguiendo el mecanismo de traducción existente.
- Reutilizar los símbolos, unidades, fases y controles que ya existen.
- No convertir el juego en un simulador militar, rediseñar la campaña completa ni introducir nuevas categorías de unidades.
- No sobrescribir los cambios locales preexistentes de `game.js` y `sw.js` ni el archivo `audio/cic-ambience.mp3`.

## Criterio de resultado

Una persona que llega sin conocer el juego puede distinguir preparación de operación, dejar al menos una salida planeada, explicar qué rango de mejora tiene comprado y reconocer cómo un piquete radar y el control de emisiones afectan su defensa. Al jugar una misión española, identifica el F/A-18M y el Eurofighter como aeronaves propias.

## Decisiones de implementación que quedan al constructor

- Cómo representar visualmente una salida planificada en el mapa y en el panel de aeronaves.
- Qué misión existente puede alojar mejor el aprendizaje de piquetes radar y silencio radioeléctrico sin alargar el tutorial.
- Cómo expresar en cada idioma el efecto actual y el siguiente rango sin sobrecargar la tarjeta de mejora.
- El valor exacto del ajuste de ritmo puede calibrarse cerca del 15 % indicado, manteniendo consistencia entre las velocidades.
