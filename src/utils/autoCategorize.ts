/**
 * Keyword-based auto-categorization for Spanish bank statement entries.
 * Returns the best matching categoryId from the seeded categories.
 */

interface Rule {
  keywords: string[];
  categoryName: string; // must match DEFAULT_CATEGORIES name exactly
  confidence: 'high' | 'medium' | 'low';
}

const RULES: Rule[] = [
  // Compra / Supermercados
  { keywords: ['mercadona', 'lidl', 'carrefour', 'aldi', 'alcampo', 'eroski', 'consum', 'dia ', 'supermercado', 'hipercor', 'el corte ingles', 'makro', 'costco', 'simply', 'ahorra', 'cash'], categoryName: 'Compra', confidence: 'high' },
  // Comida
  { keywords: ['restaurante', 'cafeteria', 'burger', 'mcdonalds', 'kfc', 'domino', 'telepizza', 'glovo', 'just eat', 'uber eats', 'deliveroo', 'pizzeria', 'hamburgueseria', 'sushi', 'kebab', 'bar ', 'cafe ', 'coffee', 'starbucks'], categoryName: 'Comida', confidence: 'high' },
  // Transporte
  { keywords: ['repsol', 'cepsa', 'bp ', 'galp', 'campsa', 'shell', 'combustible', 'gasolina', 'gasolinera', 'renfe', 'metro', 'emt ', 'tmb', 'bicing', 'blablacar', 'uber', 'cabify', 'taxi', 'parking', 'peaje', 'autopista', 'autovia', 'alsa', 'flixbus', 'avlo'], categoryName: 'Transporte', confidence: 'high' },
  // Casa / Hogar / Suministros
  { keywords: ['iberdrola', 'endesa', 'naturgy', 'gas natural', 'viesgo', 'aguas', 'canal isabel', 'sevillana', 'ayuntamiento', 'hipoteca', 'alquiler', 'arrendamiento', 'comunidad prop', 'ikea', 'leroy merlin', 'bricomart', 'aki ', 'mantenimiento hogar'], categoryName: 'Casa', confidence: 'high' },
  // Suscripciones
  { keywords: ['netflix', 'spotify', 'hbo', 'disney', 'amazon prime', 'apple', 'google play', 'youtube', 'twitch', 'adobe', 'microsoft', 'vodafone', 'movistar', 'orange', 'yoigo', 'digi ', 'pepephone', 'lowi'], categoryName: 'Suscripciones', confidence: 'high' },
  // Salud
  { keywords: ['farmacia', 'clinica', 'hospital', 'medico', 'dentista', 'optica', 'sanitas', 'adeslas', 'asisa', 'seguro medic', 'fisioterapia', 'laboratorio'], categoryName: 'Salud', confidence: 'high' },
  // Ocio / Entretenimiento
  { keywords: ['cine', 'teatro', 'concierto', 'feria', 'parque', 'museo', 'entradas', 'ticketmaster', 'fnac', 'game ', 'steam', 'playstation', 'xbox', 'nintendo'], categoryName: 'Ocio', confidence: 'high' },
  // Educacion
  { keywords: ['universidad', 'colegio', 'academia', 'escuela', 'cursos', 'formacion', 'matricula', 'libros', 'papeleria', 'fnac libro'], categoryName: 'Educacion', confidence: 'medium' },
  // Hobby
  { keywords: ['decathlon', 'intersport', 'nike', 'adidas', 'deportes', 'libreria', 'manualidades', 'jardineria'], categoryName: 'Hobby', confidence: 'medium' },
  // Trabajo / Ingresos
  { keywords: ['nomina', 'salario', 'sueldo', 'paga', 'ingreso empresa', 'transferencia empresa'], categoryName: 'Trabajo', confidence: 'high' },
  // Inversiones
  { keywords: ['dividendo', 'inversion', 'fondos', 'bolsa', 'broker', 'degiro', 'trading', 'crypto', 'bitcoin'], categoryName: 'Inversiones', confidence: 'medium' },
  // Freelance
  { keywords: ['freelance', 'autonomo', 'factura', 'honorarios', 'consultoria', 'proyecto'], categoryName: 'Freelance', confidence: 'medium' },
  // Amazon (puede ser cualquier cosa)
  { keywords: ['amazon'], categoryName: 'Compra', confidence: 'medium' },
];

export interface AutoCategorizeResult {
  categoryId: string;
  confidence: 'high' | 'medium' | 'low';
}

let categoryNameToId: Record<string, string> = {};

export function initCategoryMap(categories: { id: string; name: string }[]) {
  categoryNameToId = {};
  for (const cat of categories) {
    categoryNameToId[cat.name] = cat.id;
  }
}

export function autoCategorize(description: string): AutoCategorizeResult {
  const lower = description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  for (const rule of RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) {
        const categoryId = categoryNameToId[rule.categoryName] ?? '';
        return { categoryId, confidence: rule.confidence };
      }
    }
  }

  // No match — return empty categoryId, low confidence
  return { categoryId: '', confidence: 'low' };
}
