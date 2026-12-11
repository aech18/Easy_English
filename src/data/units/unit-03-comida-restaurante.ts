import {
  ClassifyQuestion,
  FlashcardDeck,
  FlashcardItem,
  GrammarCardData,
  PracticeQuestion,
  UnitDefinition,
  VocabItem,
} from '../types';

/**
 * Unidad 3 — Comida y Restaurante (A1–A2).
 * Fuente: docs/unidad_3_comida_y_restaurante.md
 *
 * Nota para el generador de audio (scripts/generate_audio.py): todos los textos
 * que se reproducen están escritos como literales (`en`, `audioText`,
 * `fullSentence`, `correctedSentence`, `correctSentence`, `audioFront`).
 */

const UNIT_ID = 'unit-03';

// ---------------------------------------------------------------------------
// Vocabulario
// ---------------------------------------------------------------------------

const C_NOTE = '[C] Contable: tiene plural · usa a/an, many, a few';
const U_NOTE = '[U] Incontable: sin plural · usa much, a little';

export const UNIT_3_VOCABULARY: VocabItem[] = [
  // Comidas del día
  { en: 'Breakfast', es: 'Desayuno', category: 'Comidas del Día', note: '7:00 – 9:00 a.m. · in the morning' },
  { en: 'Lunch', es: 'Almuerzo', category: 'Comidas del Día', note: '12:00 – 2:00 p.m. · at noon / afternoon' },
  { en: 'Snack', es: 'Merienda', category: 'Comidas del Día', note: '4:00 – 5:00 p.m. · in the afternoon' },
  { en: 'Dinner', es: 'Cena', category: 'Comidas del Día', note: '7:00 – 9:00 p.m. · in the evening / night' },

  // Frutas
  { en: 'Apple', es: 'Manzana', category: 'Frutas', countability: 'C', note: C_NOTE },
  { en: 'Banana', es: 'Cambur / Banana', category: 'Frutas', countability: 'C', note: C_NOTE },
  { en: 'Orange', es: 'Naranja', category: 'Frutas', countability: 'C', note: C_NOTE },
  { en: 'Strawberry', es: 'Fresa', category: 'Frutas', countability: 'C', note: C_NOTE },
  { en: 'Grapes', es: 'Uvas', category: 'Frutas', countability: 'C', note: C_NOTE },
  { en: 'Watermelon', es: 'Patilla / Sandía', category: 'Frutas', countability: 'C', note: C_NOTE },

  // Vegetales
  { en: 'Tomato', es: 'Tomate', category: 'Vegetales', countability: 'C', note: C_NOTE },
  { en: 'Carrot', es: 'Zanahoria', category: 'Vegetales', countability: 'C', note: C_NOTE },
  { en: 'Potato', es: 'Papa', category: 'Vegetales', countability: 'C', note: C_NOTE },
  { en: 'Onion', es: 'Cebolla', category: 'Vegetales', countability: 'C', note: C_NOTE },
  { en: 'Lettuce', es: 'Lechuga', category: 'Vegetales', countability: 'U', note: U_NOTE },
  { en: 'Broccoli', es: 'Brócoli', category: 'Vegetales', countability: 'U', note: U_NOTE },

  // Proteínas y lácteos
  { en: 'Chicken', es: 'Pollo', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },
  { en: 'Beef', es: 'Carne de res', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },
  { en: 'Fish', es: 'Pescado', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },
  {
    en: 'Egg',
    es: 'Huevo',
    category: 'Proteínas y Lácteos',
    countability: 'C',
    note: '[C] Excepción: el huevo SÍ se cuenta (two eggs)',
  },
  { en: 'Cheese', es: 'Queso', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },
  { en: 'Ham', es: 'Jamón', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },
  { en: 'Butter', es: 'Mantequilla', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },
  { en: 'Yogurt', es: 'Yogur', category: 'Proteínas y Lácteos', countability: 'U', note: U_NOTE },

  // Granos y panadería
  { en: 'Bread', es: 'Pan', category: 'Granos y Panadería', countability: 'U', note: U_NOTE },
  { en: 'Rice', es: 'Arroz', category: 'Granos y Panadería', countability: 'U', note: U_NOTE },
  { en: 'Pasta', es: 'Pasta', category: 'Granos y Panadería', countability: 'U', note: U_NOTE },
  { en: 'Cereal', es: 'Cereal', category: 'Granos y Panadería', countability: 'U', note: U_NOTE },
  { en: 'Sandwich', es: 'Sándwich', category: 'Granos y Panadería', countability: 'C', note: C_NOTE },
  { en: 'Cookie', es: 'Galleta', category: 'Granos y Panadería', countability: 'C', note: C_NOTE },
  {
    en: 'Cake',
    es: 'Torta / Pastel',
    category: 'Granos y Panadería',
    countability: 'U',
    note: '[U] Como porción: a piece of cake',
  },
  {
    en: 'Pizza',
    es: 'Pizza',
    category: 'Granos y Panadería',
    countability: 'U',
    note: '[U] Como porción: a slice of pizza',
  },

  // Bebidas
  { en: 'Water', es: 'Agua', category: 'Bebidas', countability: 'U', note: U_NOTE },
  { en: 'Milk', es: 'Leche', category: 'Bebidas', countability: 'U', note: U_NOTE },
  { en: 'Juice', es: 'Jugo', category: 'Bebidas', countability: 'U', note: U_NOTE },
  { en: 'Coffee', es: 'Café', category: 'Bebidas', countability: 'U', note: U_NOTE },
  { en: 'Tea', es: 'Té', category: 'Bebidas', countability: 'U', note: U_NOTE },
  { en: 'Soda', es: 'Refresco', category: 'Bebidas', countability: 'U', note: U_NOTE },

  // Envases (el líquido es [U], el envase se cuenta)
  {
    en: 'A glass of water',
    es: 'Un vaso de agua',
    category: 'Envases',
    countability: 'C',
    note: 'El envase se cuenta: two glasses of water',
  },
  {
    en: 'A cup of coffee',
    es: 'Una taza de café',
    category: 'Envases',
    countability: 'C',
    note: 'El envase se cuenta: two cups of coffee',
  },
  {
    en: 'A bottle of juice',
    es: 'Una botella de jugo',
    category: 'Envases',
    countability: 'C',
    note: 'El envase se cuenta: two bottles of juice',
  },
];

// ---------------------------------------------------------------------------
// Fichas de estudio (cheat sheet)
// ---------------------------------------------------------------------------

export const UNIT_3_GRAMMAR_CARDS: GrammarCardData[] = [
  {
    id: 'u3-warm-up',
    unitId: UNIT_ID,
    number: '01',
    title: 'Activación (Warm-Up)',
    summary: 'Preguntas para combinar Past Simple con vocabulario de comida.',
    defaultOpen: true,
    blocks: [
      {
        heading: 'Preguntas para conversar',
        table: {
          headers: ['Pregunta', 'Español', 'Inicio sugerido'],
          rows: [
            ['What did you eat for breakfast?', '¿Qué desayunaste hoy?', 'I ate _____ for breakfast.'],
            ['What did you drink yesterday?', '¿Qué bebiste ayer?', 'I drank _____.'],
            ['What is your favorite food?', '¿Cuál es tu comida favorita?', 'My favorite food is _____.'],
          ],
        },
        examples: [
          { en: 'What did you eat for breakfast?', es: 'Pasado de eat: ate' },
          { en: 'What did you drink yesterday?', es: 'Pasado de drink: drank' },
          { en: 'What is your favorite food?', es: 'Presente simple' },
        ],
      },
    ],
  },
  {
    id: 'u3-meals',
    unitId: UNIT_ID,
    number: '02',
    title: 'Las Comidas del Día (Meals of the Day)',
    summary: 'Breakfast, lunch, snack y dinner: horario habitual y momento del día.',
    blocks: [
      {
        heading: 'Comidas y horarios',
        table: {
          headers: ['Inglés', 'Español', 'Horario', 'Momento del día'],
          rows: [
            ['Breakfast', 'Desayuno', '7:00 – 9:00 a.m.', 'In the morning'],
            ['Lunch', 'Almuerzo', '12:00 – 2:00 p.m.', 'At noon / afternoon'],
            ['Snack', 'Merienda', '4:00 – 5:00 p.m.', 'In the afternoon'],
            ['Dinner', 'Cena', '7:00 – 9:00 p.m.', 'In the evening / night'],
          ],
        },
        examples: [
          { en: 'I eat eggs and bread for breakfast.', es: 'Desayuno huevos y pan.' },
          { en: 'We have chicken and rice for lunch.', es: 'Almorzamos pollo con arroz.' },
          { en: 'She eats a few cookies as a snack.', es: 'Ella merienda unas pocas galletas.' },
          { en: 'They eat pasta for dinner.', es: 'Ellos cenan pasta.' },
        ],
      },
    ],
  },
  {
    id: 'u3-food-groups',
    unitId: UNIT_ID,
    number: '03',
    title: 'Alimentos: Contables [C] e Incontables [U]',
    summary: 'Frutas, vegetales, proteínas, lácteos, granos y panadería con su etiqueta [C] / [U].',
    blocks: [
      {
        heading: 'Etiquetas',
        bullets: [
          '[C] = Countable (Contable): tiene plural y usa a/an, many, a few.',
          '[U] = Uncountable (Incontable): sin plural, usa much, a little.',
        ],
      },
      {
        heading: 'A. Frutas (Fruits)',
        callout: 'Regla rápida: la mayoría de las frutas y vegetales son CONTABLES (one apple, two carrots, three tomatoes).',
        table: {
          headers: ['Inglés', 'Español', 'Tipo'],
          rows: [
            ['Apple', 'Manzana', '[C]'],
            ['Banana', 'Cambur / Banana', '[C]'],
            ['Orange', 'Naranja', '[C]'],
            ['Strawberry', 'Fresa', '[C]'],
            ['Grapes', 'Uvas', '[C]'],
            ['Watermelon', 'Patilla / Sandía', '[C]'],
          ],
        },
      },
      {
        heading: 'B. Vegetales (Vegetables)',
        table: {
          headers: ['Inglés', 'Español', 'Tipo'],
          rows: [
            ['Tomato', 'Tomate', '[C]'],
            ['Carrot', 'Zanahoria', '[C]'],
            ['Potato', 'Papa', '[C]'],
            ['Onion', 'Cebolla', '[C]'],
            ['Lettuce', 'Lechuga', '[U]'],
            ['Broccoli', 'Brócoli', '[U]'],
          ],
        },
      },
      {
        heading: 'C. Proteínas y Lácteos (Proteins & Dairy)',
        callout: 'Regla clave: las carnes y los lácteos (chicken, fish, cheese, butter) son INCONTABLES. Excepción: Egg es CONTABLE (two eggs).',
        table: {
          headers: ['Inglés', 'Español', 'Tipo'],
          rows: [
            ['Chicken', 'Pollo', '[U]'],
            ['Beef', 'Carne de res', '[U]'],
            ['Fish', 'Pescado', '[U]'],
            ['Egg', 'Huevo', '[C]'],
            ['Cheese', 'Queso', '[U]'],
            ['Ham', 'Jamón', '[U]'],
            ['Butter', 'Mantequilla', '[U]'],
            ['Yogurt', 'Yogur', '[U]'],
          ],
        },
      },
      {
        heading: 'D. Granos y Panadería (Grains & Bakery)',
        table: {
          headers: ['Inglés', 'Español', 'Tipo'],
          rows: [
            ['Bread', 'Pan', '[U]'],
            ['Rice', 'Arroz', '[U]'],
            ['Pasta', 'Pasta', '[U]'],
            ['Cereal', 'Cereal', '[U]'],
            ['Sandwich', 'Sándwich', '[C]'],
            ['Cookie', 'Galleta', '[C]'],
            ['Cake', 'Torta / Pastel', '[U]'],
            ['Pizza', 'Pizza', '[U]'],
          ],
        },
        examples: [
          { en: 'I ate a few cookies yesterday.', es: '[C] Cookies se cuenta → a few' },
          { en: "There isn't much bread on the table.", es: '[U] Bread no se cuenta → much' },
        ],
      },
    ],
  },
  {
    id: 'u3-drinks-containers',
    unitId: UNIT_ID,
    number: '04',
    title: 'Bebidas (Drinks) y Envases (Containers)',
    summary: 'Los líquidos son incontables, pero sus envases sí se cuentan.',
    blocks: [
      {
        heading: 'Bebidas',
        table: {
          headers: ['Inglés', 'Español', 'Tipo'],
          rows: [
            ['Water', 'Agua', '[U]'],
            ['Milk', 'Leche', '[U]'],
            ['Juice', 'Jugo', '[U]'],
            ['Coffee', 'Café', '[U]'],
            ['Tea', 'Té', '[U]'],
            ['Soda', 'Refresco', '[U]'],
          ],
        },
      },
      {
        heading: 'Cómo contar bebidas',
        callout: 'El líquido es [U], el envase es [C]: two glasses of water, three cups of coffee.',
        examples: [
          { en: 'A glass of water', es: 'Un vaso de agua' },
          { en: 'A cup of coffee', es: 'Una taza de café' },
          { en: 'A bottle of juice', es: 'Una botella de jugo' },
        ],
      },
    ],
  },
  {
    id: 'u3-countable-uncountable',
    unitId: UNIT_ID,
    number: '05',
    title: 'Conexión Gramatical: Contable vs. Incontable',
    summary: 'Qué son, ejemplos, cuantificadores y la pregunta clave How many? / How much?',
    blocks: [
      {
        heading: 'Comparación',
        table: {
          headers: ['Aspecto', 'Contables [C]', 'Incontables [U]'],
          rows: [
            [
              '¿Qué son?',
              'Se pueden contar uno por uno (tienen singular y plural).',
              'Líquidos, granos o masas que no se cuentan uno por uno (sin plural).',
            ],
            [
              'Ejemplos',
              'an apple → two apples · one egg → three eggs · cookies',
              'water · milk · rice · bread · cheese · coffee',
            ],
            ['Cuantificadores', 'many, a few, some, any, a lot of', 'much, a little, some, any, a lot of'],
            ['Pregunta clave', 'How MANY apples do you want?', 'How MUCH milk is in the fridge?'],
          ],
        },
        examples: [
          { en: 'How many apples do you want?', es: '[C] → How many' },
          { en: 'How much milk is in the fridge?', es: '[U] → How much' },
        ],
      },
    ],
  },
  {
    id: 'u3-useful-phrases',
    unitId: UNIT_ID,
    number: '06',
    title: 'Frases Útiles (Useful Phrases)',
    summary: 'Gustos y disgustos, ordenar comida y hablar de cantidades.',
    blocks: [
      {
        heading: '1. Gustos y Disgustos (Likes & Dislikes)',
        examples: [
          { en: 'I like pizza and pasta.', es: 'Me gustan la pizza y la pasta.' },
          { en: "I don't like onions.", es: 'No me gustan las cebollas.' },
          { en: 'My favorite food is chicken.', es: 'Mi comida favorita es el pollo.' },
          { en: "Do you like fish? Yes, I do. / No, I don't.", es: '¿Te gusta el pescado? Sí. / No.' },
        ],
      },
      {
        heading: '2. Ordenar Comida (Ordering Food)',
        examples: [
          { en: 'I would like some rice and beef, please.', es: 'Quisiera arroz y carne, por favor.' },
          { en: 'Can I have a glass of water, please?', es: '¿Me da un vaso de agua, por favor?' },
          { en: 'Would you like some tea or coffee?', es: '¿Quisiera té o café?' },
          { en: 'Yes, please! / No, thank you.', es: '¡Sí, por favor! / No, gracias.' },
        ],
      },
      {
        heading: '3. Hablar de Cantidades (Talking About Quantities)',
        examples: [
          { en: 'There is a little milk in the fridge.', es: 'Hay un poco de leche en la nevera.' },
          { en: 'We have a lot of fruit at home.', es: 'Tenemos mucha fruta en casa.' },
          { en: "There aren't any cookies left.", es: 'No quedan galletas.' },
          { en: 'I ate a few strawberries this morning.', es: 'Comí unas pocas fresas esta mañana.' },
        ],
      },
    ],
  },
  {
    id: 'u3-restaurant',
    unitId: UNIT_ID,
    number: '07',
    title: 'En el Restaurante (Role-Play y My Dream Menu)',
    summary: 'Diálogo entre mesero y cliente, y plantilla para describir tu menú ideal.',
    blocks: [
      {
        heading: 'Opción A: Diálogo en parejas (At the Restaurant)',
        body: 'Practica en parejas: uno es el mesero (Waiter) y otro el cliente (Customer). Cambia la comida y la bebida.',
        examples: [
          { en: 'Hello! What would you like to eat today?', es: 'Waiter' },
          { en: 'Hi! I would like some chicken and rice, please.', es: 'Customer · [food 1] and [food 2]' },
          { en: 'Great! Would you like anything to drink?', es: 'Waiter' },
          { en: 'Yes, can I have a glass of juice, please?', es: 'Customer · a glass of [drink]' },
          { en: 'Sure! Anything else?', es: 'Waiter' },
          { en: 'No, thank you!', es: 'Customer' },
        ],
      },
      {
        heading: 'Opción B: Mi Menú Ideal (My Dream Menu)',
        bullets: [
          'Breakfast: I eat [food] and drink [drink].',
          'Lunch: I eat [food] and [food].',
          'Dinner: I eat [food] and drink [drink].',
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Práctica
// ---------------------------------------------------------------------------

const HOW_MANY_MUCH: ClassifyQuestion['options'] = [
  { id: 'many', label: 'HOW MANY?', hint: 'Contable [C]' },
  { id: 'much', label: 'HOW MUCH?', hint: 'Incontable [U]' },
];

const CLASSIFY_PROMPT = 'Clasifica la palabra: ¿se pregunta con HOW MANY? o con HOW MUCH?';

export const UNIT_3_EXERCISES: PracticeQuestion[] = [
  // A. Clasificar HOW MANY? vs. HOW MUCH?
  {
    id: 'cls-u3-1',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'milk',
    itemTranslation: 'leche',
    options: HOW_MANY_MUCH,
    correctOptionId: 'much',
    explanation: '"Milk" es un líquido incontable [U]: How much milk is in the fridge?',
    audioText: 'milk',
  },
  {
    id: 'cls-u3-2',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'eggs',
    itemTranslation: 'huevos',
    options: HOW_MANY_MUCH,
    correctOptionId: 'many',
    explanation: '"Egg" es la excepción contable [C] entre las proteínas: How many eggs do we need?',
    audioText: 'eggs',
  },
  {
    id: 'cls-u3-3',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'rice',
    itemTranslation: 'arroz',
    options: HOW_MANY_MUCH,
    correctOptionId: 'much',
    explanation: '"Rice" es un grano incontable [U]: no lleva plural. How much rice do you want?',
    audioText: 'rice',
  },
  {
    id: 'cls-u3-4',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'apples',
    itemTranslation: 'manzanas',
    options: HOW_MANY_MUCH,
    correctOptionId: 'many',
    explanation: 'Las frutas son contables [C]: How many apples do you want?',
    audioText: 'apples',
  },
  {
    id: 'cls-u3-5',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'cheese',
    itemTranslation: 'queso',
    options: HOW_MANY_MUCH,
    correctOptionId: 'much',
    explanation: 'Los lácteos son incontables [U]: How much cheese is there?',
    audioText: 'cheese',
  },
  {
    id: 'cls-u3-6',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'cookies',
    itemTranslation: 'galletas',
    options: HOW_MANY_MUCH,
    correctOptionId: 'many',
    explanation: '"Cookie" es contable [C] y tiene plural: How many cookies did you eat?',
    audioText: 'cookies',
  },
  {
    id: 'cls-u3-7',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'water',
    itemTranslation: 'agua',
    options: HOW_MANY_MUCH,
    correctOptionId: 'much',
    explanation: 'Los líquidos son incontables [U]: How much water do you drink?',
    audioText: 'water',
  },
  {
    id: 'cls-u3-8',
    unitId: UNIT_ID,
    kind: 'classify',
    categoryLabel: 'Contable vs. Incontable',
    prompt: CLASSIFY_PROMPT,
    item: 'bananas',
    itemTranslation: 'cambures / bananas',
    options: HOW_MANY_MUCH,
    correctOptionId: 'many',
    explanation: 'Las frutas son contables [C]: How many bananas are there?',
    audioText: 'bananas',
  },

  // B. Completar con some, any, much, many…
  {
    id: 'fb-u3-1',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'Some / Any / Much / Many',
    prompt: 'Completa la pregunta general:',
    sentenceBefore: 'Do you have ',
    sentenceAfter: ' orange juice?',
    options: ['any', 'many', 'a few', 'much'],
    correctOption: 'any',
    fullSentence: 'Do you have any orange juice?',
    explanation: 'En preguntas generales se usa "any" (contables plurales e incontables).',
    audioText: 'Do you have any orange juice?',
  },
  {
    id: 'fb-u3-2',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'How many / How much',
    prompt: 'Completa con el cuantificador correcto:',
    sentenceBefore: 'How ',
    sentenceAfter: ' sandwiches did you eat yesterday?',
    options: ['many', 'much', 'some', 'any'],
    correctOption: 'many',
    fullSentence: 'How many sandwiches did you eat yesterday?',
    explanation: '"Sandwiches" es contable plural [C], por eso se pregunta con "How many".',
    audioText: 'How many sandwiches did you eat yesterday?',
  },
  {
    id: 'fb-u3-3',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'Ordenar comida',
    prompt: 'Completa la petición cortés:',
    sentenceBefore: 'I would like ',
    sentenceAfter: ' coffee, please.',
    options: ['some', 'any', 'many', 'a few'],
    correctOption: 'some',
    fullSentence: 'I would like some coffee, please.',
    explanation: 'Para pedir u ofrecer algo con cortesía se usa "some", aunque sea una petición.',
    audioText: 'I would like some coffee, please.',
  },
  {
    id: 'fb-u3-4',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'Much / Many',
    prompt: 'Completa la oración negativa:',
    sentenceBefore: "There isn't ",
    sentenceAfter: ' cheese in the fridge.',
    options: ['much', 'many', 'a few', 'some'],
    correctOption: 'much',
    fullSentence: "There isn't much cheese in the fridge.",
    explanation: 'Negativa + incontable [U] ("cheese") → "much". "Any" también sería correcto, pero "much" resalta la cantidad.',
    audioText: "There isn't much cheese in the fridge.",
  },
  {
    id: 'fb-u3-5',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'Envases',
    prompt: 'Completa con el envase adecuado para el agua:',
    sentenceBefore: 'Can I have a ',
    sentenceAfter: ' of water, please?',
    options: ['glass', 'slice', 'piece', 'few'],
    correctOption: 'glass',
    fullSentence: 'Can I have a glass of water, please?',
    explanation: 'El agua es incontable [U]; se cuenta por su envase: a glass of water (un vaso de agua).',
    audioText: 'Can I have a glass of water, please?',
  },
  {
    id: 'fb-u3-6',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'A few / A little',
    prompt: 'Completa con el cuantificador correcto:',
    sentenceBefore: 'She eats a ',
    sentenceAfter: ' cookies as a snack.',
    options: ['few', 'little', 'much', 'lot'],
    correctOption: 'few',
    fullSentence: 'She eats a few cookies as a snack.',
    explanation: '"Cookies" es contable plural [C], por eso se usa "a few" (unas pocas).',
    audioText: 'She eats a few cookies as a snack.',
  },
  {
    id: 'fb-u3-7',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'A few / A little',
    prompt: 'Completa con el cuantificador correcto:',
    sentenceBefore: 'There is a ',
    sentenceAfter: ' milk in the fridge.',
    options: ['little', 'few', 'many', 'lot'],
    correctOption: 'little',
    fullSentence: 'There is a little milk in the fridge.',
    explanation: '"Milk" es incontable [U], por eso se usa "a little" (un poco).',
    audioText: 'There is a little milk in the fridge.',
  },
  {
    id: 'fb-u3-8',
    unitId: UNIT_ID,
    kind: 'fill-blank',
    categoryLabel: 'Comidas del Día',
    prompt: 'Completa con la comida que corresponde al mediodía:',
    sentenceBefore: 'We have chicken and rice for ',
    sentenceAfter: ' at noon.',
    options: ['lunch', 'breakfast', 'dinner', 'snack'],
    correctOption: 'lunch',
    fullSentence: 'We have chicken and rice for lunch at noon.',
    explanation: '"Lunch" (almuerzo) es la comida de las 12:00 – 2:00 p.m., at noon.',
    audioText: 'We have chicken and rice for lunch at noon.',
  },

  // C. Caza-Errores
  {
    id: 'eh-u3-1',
    unitId: UNIT_ID,
    kind: 'error-hunter',
    prompt: 'Toca la palabra con error (contable vs. incontable) y elige la corrección:',
    tokens: ['How', 'much', 'eggs', 'do', 'we', 'need?'],
    errorIndex: 1,
    errorWord: 'much',
    correctionOptions: ['many', 'a little', 'any'],
    correctCorrection: 'many',
    correctedSentence: 'How many eggs do we need?',
    explanation: '"Egg" es contable [C] (two eggs), por eso se usa "many".',
    audioText: 'How many eggs do we need?',
  },
  {
    id: 'eh-u3-2',
    unitId: UNIT_ID,
    kind: 'error-hunter',
    prompt: 'Toca la palabra con error al ordenar comida:',
    tokens: ['I', 'would', 'like', 'any', 'rice', 'and', 'beef,', 'please.'],
    errorIndex: 3,
    errorWord: 'any',
    correctionOptions: ['some', 'many', 'a few'],
    correctCorrection: 'some',
    correctedSentence: 'I would like some rice and beef, please.',
    explanation: 'Para pedir u ofrecer con cortesía se usa "some", no "any".',
    audioText: 'I would like some rice and beef, please.',
  },
  {
    id: 'eh-u3-3',
    unitId: UNIT_ID,
    kind: 'error-hunter',
    prompt: 'Toca la palabra con error en la oración negativa:',
    tokens: ['There', "aren't", 'much', 'cookies', 'left.'],
    errorIndex: 2,
    errorWord: 'much',
    correctionOptions: ['many', 'a little', 'some'],
    correctCorrection: 'many',
    correctedSentence: "There aren't many cookies left.",
    explanation: '"Cookies" es contable plural [C], por eso se usa "many".',
    audioText: "There aren't many cookies left.",
  },
  {
    id: 'eh-u3-4',
    unitId: UNIT_ID,
    kind: 'error-hunter',
    prompt: 'Toca la expresión con error (sustantivo incontable):',
    tokens: ['I', 'ate', 'two breads', 'for', 'breakfast.'],
    errorIndex: 2,
    errorWord: 'two breads',
    correctionOptions: ['some bread', 'two bread', 'a breads'],
    correctCorrection: 'some bread',
    correctedSentence: 'I ate some bread for breakfast.',
    explanation: '"Bread" es incontable [U]: no lleva plural "-s" ni números. Se dice "some bread".',
    audioText: 'I ate some bread for breakfast.',
  },

  // D. Reordenar oraciones
  {
    id: 'wo-u3-1',
    unitId: UNIT_ID,
    kind: 'word-order',
    tagLabel: 'Ordenar comida · Petición cortés',
    prompt: 'Ordena las fichas para pedir algo con cortesía:',
    scrambledTokens: ['would', 'some', 'like', 'I', 'coffee', ',', 'please'],
    targetTokens: ['I', 'would', 'like', 'some', 'coffee', ',', 'please'],
    correctSentence: 'I would like some coffee, please.',
    explanation: 'Sujeto (I) + would like + cantidad (some) + comida (coffee) + please.',
    audioText: 'I would like some coffee, please.',
  },
  {
    id: 'wo-u3-2',
    unitId: UNIT_ID,
    kind: 'word-order',
    tagLabel: 'Ordenar comida · Pregunta (?)',
    prompt: 'Ordena las fichas para formar la pregunta:',
    scrambledTokens: ['a', 'glass', 'can', 'have', 'I', 'of', 'water', '?'],
    // Fichas en minúscula (como en clase) para no delatar la primera palabra.
    targetTokens: ['can', 'I', 'have', 'a', 'glass', 'of', 'water', '?'],
    correctSentence: 'Can I have a glass of water?',
    explanation: 'Can + Sujeto (I) + have + envase (a glass of) + bebida (water)?',
    audioText: 'Can I have a glass of water?',
  },
  {
    id: 'wo-u3-3',
    unitId: UNIT_ID,
    kind: 'word-order',
    tagLabel: 'How many · Pregunta (?)',
    prompt: 'Ordena las fichas para formar la pregunta:',
    scrambledTokens: ['many', 'how', 'apples', 'want', 'do', 'you', '?'],
    targetTokens: ['how', 'many', 'apples', 'do', 'you', 'want', '?'],
    correctSentence: 'How many apples do you want?',
    explanation: 'How many + contable plural (apples) + do + sujeto (you) + verbo (want)?',
    audioText: 'How many apples do you want?',
  },
  {
    id: 'wo-u3-4',
    unitId: UNIT_ID,
    kind: 'word-order',
    tagLabel: 'Gustos · Negativa (-)',
    prompt: 'Ordena las fichas para formar la oración negativa:',
    scrambledTokens: ['like', "don't", 'I', 'onions'],
    targetTokens: ['I', "don't", 'like', 'onions'],
    correctSentence: "I don't like onions.",
    explanation: "Sujeto (I) + don't + like + comida (onions).",
    audioText: "I don't like onions.",
  },
];

// ---------------------------------------------------------------------------
// Flashcards: mazo temático "Comida y Bebidas"
// ---------------------------------------------------------------------------

const FOOD_DECK_ID = `deck-${UNIT_ID}-food`;

function slugId(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function toFoodCard(item: VocabItem): FlashcardItem {
  const isContainer = item.category === 'Envases';
  const isMeal = !item.countability;
  const tag = item.countability ? `[${item.countability}]` : '';

  const frontSubtitle = isMeal
    ? `${item.category} · ¿Qué comida es?`
    : isContainer
      ? 'Envases · ¿Cómo se dice?'
      : `${item.category} · ¿Contable [C] o Incontable [U]?`;

  const backDetail = isMeal
    ? item.note
    : isContainer
      ? `${item.note}. El líquido es [U], el envase es [C].`
      : item.countability === 'C'
        ? item.note?.startsWith('[C] Excepción')
          ? `${item.note.replace('[C] ', '')} · usa many / a few`
          : 'Contable: tiene plural · usa a/an, many, a few'
        : item.note && !item.note.startsWith('[U] Incontable')
          ? `Incontable: sin plural · ${item.note.replace('[U] ', '')}`
          : 'Incontable: sin plural · usa much, a little';

  return {
    id: `fc-${UNIT_ID}-food-${slugId(item.en)}`,
    deckId: FOOD_DECK_ID,
    unitId: UNIT_ID,
    frontTitle: item.en,
    frontSubtitle,
    backTitle: tag && !isContainer ? `${item.es}  ${tag}` : item.es,
    backDetail,
    audioFront: item.en,
  };
}

export const UNIT_3_FOOD_FLASHCARDS: FlashcardDeck = {
  id: FOOD_DECK_ID,
  unitId: UNIT_ID,
  title: `Comida y Bebidas (${UNIT_3_VOCABULARY.length})`,
  description: 'Unidad 3: comidas del día, alimentos con etiqueta [C] / [U] y envases para contar bebidas.',
  cards: UNIT_3_VOCABULARY.map(toFoodCard),
};

// ---------------------------------------------------------------------------
// Definición de la unidad
// ---------------------------------------------------------------------------

export const UNIT_03: UnitDefinition = {
  id: UNIT_ID,
  code: 'Unidad 3',
  title: 'Unidad 3: Comida y Restaurante',
  shortTitle: 'Comida y Restaurante',
  subtitle:
    'Comidas del día, alimentos contables [C] e incontables [U], bebidas y envases, frases útiles y role-play en el restaurante.',
  cheatSheet: UNIT_3_GRAMMAR_CARDS,
  vocabulary: UNIT_3_VOCABULARY,
  exercises: UNIT_3_EXERCISES,
  customFlashcards: [UNIT_3_FOOD_FLASHCARDS],
  generateVocabularyDeck: false,
};
