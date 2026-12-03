/**
 * Utilidades de ciberseguridad del cliente (SGCN).
 * - Protección contra CSV / Excel Formula Injection (OWASP).
 * - Validación estricta de URLs externas para prevenir XSS por protocolo javascript:.
 */

const DANGEROUS_FORMULA_PREFIX = /^[=+\-@\t\r]/;
const PLAIN_NEGATIVE_NUMBER = /^-\d+(?:[.,]\d+)?$/;

/**
 * Neutraliza cadenas que podrían interpretarse como fórmulas al abrir un CSV o .xlsx en Excel.
 * Respeta números puros (incluyendo coordenadas negativas como -74.08).
 */
export const sanitizeSpreadsheetCell = (value) => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number' || typeof value === 'boolean') return value;
    const str = String(value);
    if (DANGEROUS_FORMULA_PREFIX.test(str) && !PLAIN_NEGATIVE_NUMBER.test(str.trim())) {
        return `'${str}`;
    }
    return str;
};

/**
 * Aplica sanitizeSpreadsheetCell a todos los valores de texto de un objeto fila para SheetJS.
 */
export const sanitizeSpreadsheetRow = (row) => {
    const clean = {};
    for (const [k, v] of Object.entries(row)) {
        clean[k] = sanitizeSpreadsheetCell(v);
    }
    return clean;
};

/**
 * Valida que una URL externa use exclusivamente http:// o https:// (bloquea javascript:, data:, etc.).
 */
export const isSafeHttpUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
        const parsed = new URL(rawUrl.trim());
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
};

