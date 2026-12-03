/**
 * Utilidades de Análisis de Impacto al Negocio (BIA — Procesos Críticos, RTO y MTPD).
 *
 * - Asocia los procesos del BIA (src/data/procesos.json o Excel actualizado cargado en sesión)
 *   con las sedes de Colmédica (sedes.json).
 * - Identifica ubicaciones externas / terceros de referencia (Emtelco, Grupo ASD, Oficina Arizona, Call Center USC POS).
 * - Calcula, ordena y clasifica los procesos que pueden interrumpirse al trazar una zona en el mapa.
 */

const normalizeText = (str) =>
    String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

export const parseRtoToHours = (rtoStr) => {
    const s = normalizeText(rtoStr);
    const m = s.match(/(\d+(?:[.,]\d+)?)/);
    const n = m ? parseFloat(m[1].replace(',', '.')) : 9999;
    if (s.includes('min')) return n / 60;
    if (s.includes('hora') || /\bh\b/.test(s)) return n;
    if (s.includes('dia')) return n * 24;
    if (s.includes('semana')) return n * 168;
    if (s.includes('mes')) return n * 720;
    return n;
};

export const CRITICIDAD_ORDER = {
    critico: 1,
    critica: 1,
    esencial: 2,
    importante: 3,
    alta: 3,
    'de apoyo': 4,
    apoyo: 4,
    media: 4,
    baja: 5,
};

export const normalizeCriticidad = (crit) => {
    const norm = normalizeText(crit);
    if (norm === 'critico' || norm === 'critica') return 'Crítico';
    if (norm === 'esencial') return 'Esencial';
    if (norm === 'importante' || norm === 'alta') return 'Importante';
    return 'De Apoyo';
};

export const isCriticalOrEssential = (crit) => {
    const cat = normalizeCriticidad(crit);
    return cat === 'Crítico' || cat === 'Esencial';
};

export const getMinRtoLabel = (procesosList = []) => {
    if (!Array.isArray(procesosList) || procesosList.length === 0) return 'N/A';
    const sorted = [...procesosList].sort(
        (a, b) => (a.rto_horas ?? parseRtoToHours(a.rto)) - (b.rto_horas ?? parseRtoToHours(b.rto))
    );
    return sorted[0]?.rto || 'N/A';
};

export const getCriticidadRank = (crit) => {
    const norm = normalizeText(crit);
    return CRITICIDAD_ORDER[norm] || 5;
};

export const getCriticidadColors = (crit) => {
    const cat = normalizeCriticidad(crit);
    if (cat === 'Crítico') {
        return { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5', hex: '#dc2626', rgb: [185, 28, 28], fillRgb: [254, 226, 226] };
    }
    if (cat === 'Esencial') {
        return { bg: '#ffedd5', text: '#9a3412', border: '#fdba74', hex: '#ea580c', rgb: [194, 65, 12], fillRgb: [255, 237, 213] };
    }
    if (cat === 'Importante') {
        return { bg: '#fef9c3', text: '#854d0e', border: '#fde047', hex: '#eab308', rgb: [133, 77, 14], fillRgb: [254, 249, 195] };
    }
    return { bg: '#dcfce7', text: '#166534', border: '#86efac', hex: '#16a34a', rgb: [22, 101, 52], fillRgb: [220, 252, 231] };
};

// Ubicaciones de terceros / externas que se mantienen como referencia en los datos (no como pines de sede Colmédica)
const EXTERNAL_LOCATION_PATTERNS = [
    'emtelco',
    'grupo asd',
    'oficina arizona',
    'call center usc',
];

export const isExternalLocationName = (locName) => {
    const norm = normalizeText(locName);
    if (!norm) return false;
    return EXTERNAL_LOCATION_PATTERNS.some((pat) => norm.includes(pat));
};

/**
 * Resuelve una etiqueta de ubicación del Excel BIA (ej. "Calle 93", "Call 93", "CALLE 63",
 * "CMC Alto Prado", "Todas las sedes UMD", "Torre 122 Santa Bárbara") a una lista de IDs de sedes
 * en sedes.json. Retorna [] si es ubicación externa o sin coincidencia.
 */
export const matchLocationToSedeIds = (rawLocation, sedes = []) => {
    const norm = normalizeText(rawLocation);
    if (!norm || isExternalLocationName(norm)) return [];

    // Caso 1: "Todas las sedes UMD" / "Todas las sedes de UMD" -> todos los Centros Médicos (todas menos Sede Administrativa id 13)
    if (norm.includes('todas las sedes')) {
        return sedes.filter((s) => s.id !== 13).map((s) => s.id);
    }

    // Caso 2: Mapeos explícitos conocidos del BIA Colmédica/Aliansalud/UMD
    const explicitRules = [
        { test: (t) => t.includes('calle 93') || t.includes('call 93'), sedeId: 10 },
        { test: (t) => t.includes('calle 63') || t.includes('sede administrativa'), sedeId: 13 },
        { test: (t) => t.includes('bulevar'), sedeId: 2 },
        { test: (t) => t.includes('plaza central'), sedeId: 11 },
        { test: (t) => t.includes('santa barbara') || t.includes('torre 122'), sedeId: 15 },
        { test: (t) => t.includes('cedritos'), sedeId: 4 },
        { test: (t) => t.includes('salitre'), sedeId: 12 },
        { test: (t) => t.includes('chapinero'), sedeId: 5 },
        { test: (t) => t.includes('alto prado') || t.includes('barranquilla'), sedeId: 18 },
        { test: (t) => t.includes('belaire'), sedeId: 1 },
        { test: (t) => t.includes('bocagrande'), sedeId: 22 },
        { test: (t) => t.includes('ramblas'), sedeId: 21 },
        { test: (t) => t.includes('bucaramanga'), sedeId: 19 },
        { test: (t) => t.includes('cali'), sedeId: 20 },
        { test: (t) => t.includes('calle 185'), sedeId: 3 },
        { test: (t) => t.includes('chia'), sedeId: 23 },
        { test: (t) => t.includes('colina'), sedeId: 6 },
        { test: (t) => t.includes('country park'), sedeId: 7 },
        { test: (t) => t.includes('ibague'), sedeId: 24 },
        { test: (t) => t.includes('manizales'), sedeId: 25 },
        { test: (t) => t.includes('medellin'), sedeId: 26 },
        { test: (t) => t.includes('metropolis'), sedeId: 8 },
        { test: (t) => t.includes('multiplaza'), sedeId: 9 },
        { test: (t) => t.includes('neiva'), sedeId: 27 },
        { test: (t) => t.includes('pereira'), sedeId: 28 },
        { test: (t) => t.includes('suba'), sedeId: 14 },
        { test: (t) => t.includes('unicentro'), sedeId: 16 },
        { test: (t) => t.includes('usaquen'), sedeId: 17 },
        { test: (t) => t.includes('villavicencio'), sedeId: 29 },
        { test: (t) => t.includes('yopal'), sedeId: 30 },
    ];

    for (const rule of explicitRules) {
        if (rule.test(norm)) {
            const exists = sedes.some((s) => s.id === rule.sedeId);
            if (exists) return [rule.sedeId];
        }
    }

    // Caso 3: Coincidencia genérica por nombre o ciudad de sede (útil para futuras sedes en 2027)
    const matched = sedes.filter((s) => {
        const sn = normalizeText(s.nombre.replace('Colmédica', ''));
        const sc = normalizeText(s.ciudad);
        return (sn && norm.includes(sn)) || (sc && norm === sc);
    });
    return matched.map((s) => s.id);
};

/**
 * Asocia cada sede de sedes.json con su lista de procesos BIA correspondientes.
 */
export const attachProcessesToSedes = (sedes = [], procesos = []) => {
    const bySedeId = new Map();
    sedes.forEach((s) => bySedeId.set(s.id, []));

    procesos.forEach((proc) => {
        const matchedIds = new Set();
        const ubicaciones = Array.isArray(proc.ubicaciones) ? proc.ubicaciones : [];

        ubicaciones.forEach((u) => {
            const ids = matchLocationToSedeIds(u, sedes);
            ids.forEach((id) => matchedIds.add(id));
        });

        matchedIds.forEach((sedeId) => {
            const list = bySedeId.get(sedeId);
            if (list) {
                list.push({
                    ...proc,
                    criticidad: normalizeCriticidad(proc.criticidad),
                    rto_horas: proc.rto_horas ?? parseRtoToHours(proc.rto),
                });
            }
        });
    });

    return sedes.map((sede) => {
        const list = (bySedeId.get(sede.id) || []).sort((a, b) => {
            const rankDiff = getCriticidadRank(a.criticidad) - getCriticidadRank(b.criticidad);
            if (rankDiff !== 0) return rankDiff;
            return (a.rto_horas || 9999) - (b.rto_horas || 9999);
        });
        return {
            ...sede,
            procesos: list,
        };
    });
};

/**
 * Obtiene la lista plana de todos los procesos que pueden interrumpirse dadas las sedes
 * en Afectación Directa y las sedes Cercanas, ordenada por:
 * 1) Afectación Directa antes que Cercana
 * 2) Criticidad (Esencial -> Importante -> De Apoyo)
 * 3) Menor RTO en horas primero
 */
export const getImpactedProcesses = (affectedSedes = [], nearbySedes = []) => {
    const rows = [];

    const appendFromSedes = (sedesList, estadoLabel, estadoOrder) => {
        (sedesList || []).forEach((sede) => {
            const procs = Array.isArray(sede.procesos) ? sede.procesos : [];
            procs.forEach((p) => {
                rows.push({
                    key: `${estadoOrder}-${sede.id}-${p.id}`,
                    estado_sede: estadoLabel,
                    estado_order: estadoOrder,
                    sede_id: sede.id,
                    sede_nombre: sede.nombre,
                    sede_ciudad: sede.ciudad,
                    sede_direccion: sede.direccion,
                    compania: p.compania || 'COLMEDICA',
                    proceso: p.proceso || '-',
                    subproceso: p.subproceso || '-',
                    criticidad: normalizeCriticidad(p.criticidad),
                    rto: p.rto || '-',
                    rto_horas: p.rto_horas ?? parseRtoToHours(p.rto),
                    mtpd: p.mtpd || '-',
                    ubicaciones_origen: (p.ubicaciones || []).join(' / '),
                });
            });
        });
    };

    appendFromSedes(affectedSedes, 'Afectación Directa', 1);
    appendFromSedes(nearbySedes, 'Sede Cercana', 2);

    rows.sort((a, b) => {
        if (a.estado_order !== b.estado_order) return a.estado_order - b.estado_order;
        const critDiff = getCriticidadRank(a.criticidad) - getCriticidadRank(b.criticidad);
        if (critDiff !== 0) return critDiff;
        if (a.rto_horas !== b.rto_horas) return a.rto_horas - b.rto_horas;
        return a.sede_nombre.localeCompare(b.sede_nombre);
    });

    return rows;
};

/**
 * Agrupa los subprocesos impactados por (Proceso + Subproceso) para reportes ejecutivos sin repeticiones,
 * consolidando compañías y sedes en riesgo (Directa vs. Cercana) y conservando la criticidad y RTO más estrictos.
 */
export const groupImpactedProcesses = (impactedProcesses = []) => {
    const map = new Map();

    (impactedProcesses || []).forEach((p) => {
        const key = `${normalizeText(p.proceso)}||${normalizeText(p.subproceso)}`;
        const cleanSede = String(p.sede_nombre || '').replace(/^Colmédica\s+/i, '').trim() || p.sede_nombre || '-';
        const crit = normalizeCriticidad(p.criticidad);
        const rtoHours = p.rto_horas ?? parseRtoToHours(p.rto);
        const mtpdHours = parseRtoToHours(p.mtpd);
        const isDirect = p.estado_sede === 'Afectación Directa';

        if (!map.has(key)) {
            map.set(key, {
                key,
                proceso: p.proceso || '-',
                subproceso: p.subproceso || '-',
                companiasSet: new Set(p.compania ? [p.compania] : []),
                sedesDirectasSet: new Set(isDirect ? [cleanSede] : []),
                sedesCercanasSet: new Set(!isDirect ? [cleanSede] : []),
                criticidad: crit,
                rto: p.rto || '-',
                rto_horas: rtoHours,
                mtpd: p.mtpd || '-',
                mtpd_horas: mtpdHours,
            });
            return;
        }

        const item = map.get(key);
        if (p.compania) item.companiasSet.add(p.compania);
        if (isDirect) {
            item.sedesDirectasSet.add(cleanSede);
            item.sedesCercanasSet.delete(cleanSede);
        } else if (!item.sedesDirectasSet.has(cleanSede)) {
            item.sedesCercanasSet.add(cleanSede);
        }

        if (getCriticidadRank(crit) < getCriticidadRank(item.criticidad)) {
            item.criticidad = crit;
        }
        if (rtoHours < item.rto_horas) {
            item.rto_horas = rtoHours;
            item.rto = p.rto || item.rto;
        }
        if (mtpdHours < item.mtpd_horas) {
            item.mtpd_horas = mtpdHours;
            item.mtpd = p.mtpd || item.mtpd;
        }
    });

    return Array.from(map.values())
        .map((item) => ({
            key: item.key,
            proceso: item.proceso,
            subproceso: item.subproceso,
            companias: Array.from(item.companiasSet).sort((a, b) => a.localeCompare(b)),
            sedesDirectas: Array.from(item.sedesDirectasSet).sort((a, b) => a.localeCompare(b)),
            sedesCercanas: Array.from(item.sedesCercanasSet).sort((a, b) => a.localeCompare(b)),
            criticidad: item.criticidad,
            rto: item.rto,
            rto_horas: item.rto_horas,
            mtpd: item.mtpd,
        }))
        .sort((a, b) => {
            const critDiff = getCriticidadRank(a.criticidad) - getCriticidadRank(b.criticidad);
            if (critDiff !== 0) return critDiff;
            const aDirect = a.sedesDirectas.length > 0 ? 0 : 1;
            const bDirect = b.sedesDirectas.length > 0 ? 0 : 1;
            if (aDirect !== bDirect) return aDirect - bDirect;
            if (a.rto_horas !== b.rto_horas) return a.rto_horas - b.rto_horas;
            return `${a.proceso} ${a.subproceso}`.localeCompare(`${b.proceso} ${b.subproceso}`);
        });
};

/**
 * Extrae los procesos asociados a ubicaciones externas / terceros (referencia BIA)
 * o sin sede física mapeada.
 */
export const getExternalReferenceProcesses = (procesos = [], sedes = []) => {
    const externalRows = [];
    (procesos || []).forEach((p) => {
        const ubicaciones = Array.isArray(p.ubicaciones) ? p.ubicaciones : [];
        const extLocs = ubicaciones.filter((u) => isExternalLocationName(u));
        const hasNoLoc = ubicaciones.length === 0;

        if (extLocs.length > 0) {
            extLocs.forEach((loc) => {
                externalRows.push({
                    ubicacion_externa: loc,
                    compania: p.compania || '-',
                    proceso: p.proceso || '-',
                    subproceso: p.subproceso || '-',
                    criticidad: p.criticidad || '-',
                    rto: p.rto || '-',
                    rto_horas: p.rto_horas ?? parseRtoToHours(p.rto),
                    mtpd: p.mtpd || '-',
                });
            });
        } else if (hasNoLoc) {
            externalRows.push({
                ubicacion_externa: 'Sin ubicación física asignada (Referencia)',
                compania: p.compania || '-',
                proceso: p.proceso || '-',
                subproceso: p.subproceso || '-',
                criticidad: p.criticidad || '-',
                rto: p.rto || '-',
                rto_horas: p.rto_horas ?? parseRtoToHours(p.rto),
                mtpd: p.mtpd || '-',
            });
        } else {
            // Verificar si alguna ubicación no hizo match con ninguna sede conocida
            ubicaciones.forEach((u) => {
                if (matchLocationToSedeIds(u, sedes).length === 0) {
                    externalRows.push({
                        ubicacion_externa: u,
                        compania: p.compania || '-',
                        proceso: p.proceso || '-',
                        subproceso: p.subproceso || '-',
                        criticidad: p.criticidad || '-',
                        rto: p.rto || '-',
                        rto_horas: p.rto_horas ?? parseRtoToHours(p.rto),
                        mtpd: p.mtpd || '-',
                    });
                }
            });
        }
    });

    return externalRows.sort((a, b) => {
        const critDiff = getCriticidadRank(a.criticidad) - getCriticidadRank(b.criticidad);
        if (critDiff !== 0) return critDiff;
        return a.rto_horas - b.rto_horas;
    });
};

/**
 * Parsea un arreglo JSON proveniente de SheetJS (sheet_to_json) de un archivo Excel
 * con el formato de "plantilla procesos.xlsx" (para actualizaciones anuales 2027+).
 */
export const parseProcesosRowsFromExcel = (jsonRows = []) => {
    const getCol = (row, candidates) => {
        const keys = Object.keys(row);
        for (const cand of candidates) {
            const normCand = normalizeText(cand).replace(/[^a-z0-9]/g, '');
            const found = keys.find((k) => {
                const nk = normalizeText(k).replace(/[^a-z0-9]/g, '');
                return nk === normCand || nk.includes(normCand);
            });
            if (found !== undefined && row[found] !== undefined && row[found] !== null && String(row[found]).trim() !== '') {
                return String(row[found]).trim();
            }
        }
        return '';
    };

    return jsonRows
        .map((r, idx) => {
            const proceso = getCol(r, ['Proceso']);
            const subproceso = getCol(r, ['Subproceso', 'Sub-proceso', 'Sub Proceso']);
            if (!proceso && !subproceso) return null;

            const rto = getCol(r, ['RTO Sub-Proceso', 'RTO', 'RTO Subproceso']);
            const mtpd = getCol(r, ['MTPD del Proceso', 'MTPD', 'MTPD Proceso']);
            const criticidad = getCol(r, ['categoria de criticidad', 'Criticidad', 'Categoria']);
            const compania = getCol(r, ['Compañía', 'Compania', 'Empresa']) || 'COLMEDICA';

            const ubics = [
                getCol(r, ['Ubicación 1', 'Ubicacion 1', 'Sede 1', 'Sede']),
                getCol(r, ['Ubicación 2', 'Ubicacion 2', 'Sede 2']),
                getCol(r, ['Ubicación 3', 'Ubicacion 3', 'Sede 3']),
                getCol(r, ['Ubicación 4', 'Ubicacion 4', 'Sede 4']),
            ].filter(Boolean);

            return {
                id: idx + 1,
                compania,
                proceso: proceso || subproceso,
                subproceso: subproceso || proceso,
                rto: rto || '-',
                rto_horas: parseRtoToHours(rto),
                mtpd: mtpd || '-',
                criticidad: normalizeCriticidad(criticidad),
                ubicaciones: ubics,
            };
        })
        .filter(Boolean);
};

