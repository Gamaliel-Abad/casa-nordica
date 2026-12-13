/**
 * Catálogo de modelos — única fuente de verdad de los datos del catálogo.
 *
 * Fuentes: PRODUCT.md. Superficie y ciudad son atributos de catálogo y
 * NUNCA se presentan como una construcción realizada. No existen
 * habitaciones, año, estado ni características que no estén aquí.
 */

export interface Plate {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Technical caption. Never attributes a material image to a model. */
  caption?: string;
  /** CSS object-position when the frame crops the source. */
  position?: string;
}

export type HeroLayout = "bleed" | "contained";
export type SecondaryVariant = "right" | "left" | "full";

export interface Model {
  /** Folio number in the index. */
  n: string;
  slug: string;
  name: string;
  /** Ciudad de referencia — never framed as a completed location. */
  city: string;
  /** Square metres, a catalog attribute. */
  area: string;
  hero: Plate;
  heroLayout: HeroLayout;
  /** Display line of the project note. */
  lead: string;
  body: string[];
  secondary: Plate & { variant: SecondaryVariant };
}

export const models: Model[] = [
  {
    n: "01",
    slug: "casa-umbral",
    name: "Casa Umbral",
    city: "Querétaro",
    area: "245 m²",
    hero: {
      src: "/images/projects/casa-umbral.jpg",
      width: 1680,
      height: 1680,
      alt: "Casa Umbral: patio cuadrado con un olivo central y espejo de agua, muros de concreto aparente y luz de tarde.",
      position: "50% 60%",
    },
    heroLayout: "bleed",
    lead: "245 m² <em>para empezar</em>, con Querétaro como ciudad de referencia.",
    body: [
      "Casa Umbral es una de las tres propuestas con las que abre el encargo. No es una casa cerrada ni un proyecto ya resuelto: fija una superficie y un punto de partida.",
      "La propuesta se organiza alrededor de un patio: el agua en el centro, la sombra en los bordes y la vida diaria mirando hacia adentro. Es una casa de umbral —se entra, se cruza y se habita al otro lado—.",
      "Sobre esa base ajustamos la distribución al terreno, a la orientación y a quien la va a habitar. El resultado se dibuja contigo; no se entrega hecho.",
    ],
    secondary: {
      src: "/images/details/detalle-concreto.jpg",
      width: 1872,
      height: 1248,
      alt: "Muro de concreto aparente con textura de cimbra, juntas y huecos de tirante, bajo una sombra diagonal.",
      caption: "Fig. 01 — Concreto",
      variant: "right",
    },
  },
  {
    n: "02",
    slug: "casa-olivo",
    name: "Casa Olivo",
    city: "San Miguel de Allende",
    area: "310 m²",
    hero: {
      src: "/images/projects/casa-olivo.jpg",
      width: 1500,
      height: 1000,
      alt: "Casa Olivo: vivienda de una planta con fachada de piedra, pórtico de madera y jardín de agaves entre olivos.",
      position: "50% 50%",
    },
    heroLayout: "contained",
    lead: "310 m² <em>de partida</em>, con San Miguel de Allende como ciudad de referencia.",
    body: [
      "Casa Olivo es la propuesta de mayor superficie del catálogo. Tampoco es una casa cerrada: fija una escala y un punto de partida.",
      "La propuesta se resuelve en una sola planta, con un pórtico de madera y aleros que prolongan la sombra. Todo ocurre a la misma altura, y el jardín acompaña cada estancia.",
      "Sobre esa base ajustamos la distribución al terreno, a la orientación y a quien la va a habitar. El resultado se dibuja contigo; no se entrega hecho.",
    ],
    secondary: {
      src: "/images/details/detalle-madera.jpg",
      width: 1600,
      height: 1200,
      alt: "Celosía de listones de roble con sombra diagonal sobre un muro de cal y vegetación al fondo.",
      caption: "Fig. 02 — Madera",
      variant: "left",
    },
  },
  {
    n: "03",
    slug: "casa-horizonte",
    name: "Casa Horizonte",
    city: "Juriquilla",
    area: "190 m²",
    hero: {
      src: "/images/projects/casa-horizonte.jpg",
      width: 2560,
      height: 1440,
      alt: "Casa Horizonte: pabellón de una planta con losa volada, ventanal continuo y paisaje seco al atardecer.",
      position: "50% 50%",
    },
    heroLayout: "bleed",
    lead: "190 m²: el punto de partida <em>más contenido</em> del catálogo.",
    body: [
      "Casa Horizonte es la propuesta más contenida del catálogo. Como las otras dos, no es una casa cerrada: fija una superficie y un punto de partida.",
      "La propuesta es un pabellón de un piso: un ventanal continuo, una losa que se extiende sobre el paisaje y la luz rasante. El programa se recoge bajo esa cubierta, y el horizonte hace el resto.",
      "Sobre esa base ajustamos la distribución al terreno, a la orientación y a quien la va a habitar. El resultado se dibuja contigo; no se entrega hecho.",
    ],
    secondary: {
      src: "/images/atmosphere/luz-espacio.jpg",
      width: 1400,
      height: 932,
      alt: "Sombra diagonal de una hoja de agave sobre un muro de cal, con luz de tarde.",
      caption: "Fig. 03 — Sombra",
      variant: "full",
    },
  },
];

export const getModel = (slug: string) => models.find((m) => m.slug === slug);

/** El lead como texto plano (sin énfasis): para contextos DM Sans, donde
 *  no hay cursiva enviada y la itálica sintética degrada la voz. */
export const leadText = (lead: string) => lead.replace(/<[^>]*>/g, "");

export const getNextModel = (slug: string) => {
  const i = models.findIndex((m) => m.slug === slug);
  return models[(i + 1) % models.length]!;
};
