import { utils, writeFile } from 'xlsx';
import { getImpactedProcesses, getExternalReferenceProcesses, getMinRtoLabel, normalizeCriticidad } from './biaUtils';
import { calcDistanceKm, formatDistanceKm } from './geoUtils';
import { sanitizeSpreadsheetCell, sanitizeSpreadsheetRow } from './securityUtils';

export const downloadColaboradoresCSV = (colaboradores, filename = 'colaboradores_afectados.csv') => {
    if (!colaboradores || colaboradores.length === 0) {
        alert("No hay datos para exportar.");
        return;
    }

    // Columnas anonimizadas para cruce manual con el Excel local del analista:
    // Sin Nombres, sin Cédula, sin ID SAP, sin Celular ni Correo.
    // Incluye Consecutivo, Fila exacta del Excel, Compañía, Jerarquía (Gerencia), Dirección y Sede Cercana.
    const headers = [
        "Consecutivo", "Fila_Excel", "Compañia", "Jerarquia_Gerencia",
        "Modalidad_Trabajo", "Direccion", "Ciudad_Detectada", "Sede_Mas_Cercana"
    ];

    // Mapa de columna → campo en el objeto del colaborador
    const fieldMap = {
        "Consecutivo": (c) => `Colaborador ${c.id}`,
        "Fila_Excel": (c) => c.fila_excel || (c.id + 1),
        "Compañia": (c) => c.compania || 'Colmédica',
        "Jerarquia_Gerencia": (c) => c.gerencia || '',
        "Modalidad_Trabajo": (c) => c.modalidad || 'Presencial',
        "Direccion": (c) => c.direccion || '',
        "Ciudad_Detectada": (c) => c.ciudad || '',
        "Sede_Mas_Cercana": (c) => c.sede_nombre || '',
    };

    const rows = colaboradores.map(c => {
        return headers.map(header => {
            const field = fieldMap[header];
            const rawVal = typeof field === 'function' ? field(c) : (c[field] ?? '');
            const safeVal = sanitizeSpreadsheetCell(rawVal);
            const stringVal = String(safeVal).replace(/"/g, '""');
            return `"${stringVal}"`;
        }).join(';');
    });

    // BOM UTF-8 para que Excel abra correctamente los caracteres especiales
    const csvContent = "\uFEFF" + headers.join(';') + "\n" + rows.join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

// Helper seguro de escritura de hojas (protección contra Formula Injection en Excel)
const createSafeSheet = (rows) => utils.json_to_sheet(rows.map(sanitizeSpreadsheetRow));

/**
 * Genera y descarga un Libro Excel Multipestaña (.xlsx) optimizado para Tablas Dinámicas en Excel
 * con todo el análisis de afectación: Resumen, Procesos BIA (RTO/MTPD), Sedes, Colaboradores (PII anónimo),
 * Ubicaciones Externas de Referencia y Red de Apoyo Cercana.
 */
export const downloadImpactExcelWorkbook = ({
    eventDetails = {},
    user = {},
    bufferRadiusKm = 2,
    affectedSedes = [],
    nearbySedes = [],
    allSedes = [],
    affectedColaboradores = [],
    procesos = [],
    infrastructurePoints = [],
    referenceCenter = null
}) => {
    try {
        const wb = utils.book_new();
        const impactedProcesses = getImpactedProcesses(affectedSedes, nearbySedes);
        const externalRefProcesses = getExternalReferenceProcesses(procesos, allSedes);

        const radiusLabel = bufferRadiusKm < 1 ? `${bufferRadiusKm * 1000}m` : `${bufferRadiusKm}km`;
        const critCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'Crítico').length;
        const esCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'Esencial').length;
        const impCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'Importante').length;
        const apoCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'De Apoyo').length;

        const formatDist = (lat, lon) => {
            if (!referenceCenter || !lat || !lon) return '';
            const dKm = calcDistanceKm(referenceCenter.lat, referenceCenter.lon, parseFloat(lat), parseFloat(lon));
            return formatDistanceKm(dKm);
        };

        const alertLevelMap = {
            azul: 'AZUL (Informativo)',
            verde: 'AZUL (Informativo)',
            amarillo: 'AMARILLO (Moderado)',
            naranja: 'NARANJA (Alto)',
            rojo: 'ROJO (Crítico)',
        };
        const nivelAlertaLabel = alertLevelMap[(eventDetails?.nivel_alerta || 'azul').toLowerCase()] || 'AZUL (Informativo)';

        // ── Hoja 1: Resumen Ejecutivo del Evento ──────────────────────────────
        const resumenRows = [
            { Campo: 'Fecha y Hora del Reporte', Valor: new Date().toLocaleString('es-CO') },
            { Campo: 'Generado por', Valor: user?.name || 'Analista SGCN' },
            { Campo: 'Tipo de Evento', Valor: eventDetails?.type || 'No especificado' },
            { Campo: 'Nivel de Alerta', Valor: nivelAlertaLabel },
            { Campo: 'Descripción del Evento', Valor: eventDetails?.description || 'Sin descripción' },
            { Campo: 'Radio de Sedes Cercanas Configurado', Valor: radiusLabel },
            { Campo: 'Sedes Totales Monitoreadas', Valor: allSedes.length },
            { Campo: 'Sedes en Afectación Directa (Polígono)', Valor: affectedSedes.length },
            { Campo: `Sedes Cercanas (< ${radiusLabel})`, Valor: nearbySedes.length },
            { Campo: 'Total Procesos/Subprocesos Potencialmente Interrumpidos', Valor: impactedProcesses.length },
            { Campo: '  - Categoría Crítico', Valor: critCount },
            { Campo: '  - Categoría Esencial', Valor: esCount },
            { Campo: '  - Categoría Importante', Valor: impCount },
            { Campo: '  - Categoría De Apoyo', Valor: apoCount },
            { Campo: 'Colaboradores en Zona de Riesgo (Anónimo)', Valor: affectedColaboradores.length },
            { Campo: 'Procesos en Ubicaciones Externas (Referencia BIA)', Valor: externalRefProcesses.length },
        ];
        const wsResumen = createSafeSheet(resumenRows);
        wsResumen['!cols'] = [{ wch: 48 }, { wch: 65 }];
        utils.book_append_sheet(wb, wsResumen, 'Resumen_Evento');

        // ── Hoja 2: Procesos Afectados BIA (Ideal para Tabla Dinámica) ────────
        const procesosRows = impactedProcesses.length > 0
            ? impactedProcesses.map(p => ({
                Estado_Sede: p.estado_sede,
                Sede: p.sede_nombre,
                Ciudad: p.sede_ciudad,
                Distancia_Evento: formatDist(
                    [...affectedSedes, ...nearbySedes].find(s => s.id === p.sede_id)?.latitud,
                    [...affectedSedes, ...nearbySedes].find(s => s.id === p.sede_id)?.longitud
                ),
                Compañia: p.compania,
                Proceso: p.proceso,
                Subproceso: p.subproceso,
                Categoria_Criticidad: p.criticidad,
                RTO_Subproceso: p.rto,
                RTO_Horas_Num: p.rto_horas,
                MTPD_Proceso: p.mtpd,
                Ubicaciones_BIA: p.ubicaciones_origen
            }))
            : [{
                Estado_Sede: 'Sin sedes dentro de zona directa o cercana',
                Sede: '-',
                Ciudad: '-',
                Distancia_Evento: '-',
                Compañia: '-',
                Proceso: '-',
                Subproceso: '-',
                Categoria_Criticidad: '-',
                RTO_Subproceso: '-',
                RTO_Horas_Num: '',
                MTPD_Proceso: '-',
                Ubicaciones_BIA: '-'
            }];
        const wsProcesos = createSafeSheet(procesosRows);
        wsProcesos['!cols'] = [
            { wch: 18 }, { wch: 28 }, { wch: 15 }, { wch: 16 },
            { wch: 14 }, { wch: 32 }, { wch: 38 }, { wch: 18 },
            { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 28 }
        ];
        utils.book_append_sheet(wb, wsProcesos, 'Procesos_Afectados_BIA');

        // ── Hoja 3: Sedes Impactadas (Directas y Cercanas) ────────────────────
        const combinedSedes = [
            ...affectedSedes.map(s => ({ ...s, _estado: 'Afectación Directa' })),
            ...nearbySedes.map(s => ({ ...s, _estado: `Sede Cercana (< ${radiusLabel})` }))
        ];
        const sedesRows = combinedSedes.length > 0
            ? combinedSedes.map(s => {
                const pList = s.procesos || [];
                return {
                    Estado: s._estado,
                    Sede: s.nombre,
                    Ciudad: s.ciudad,
                    Direccion: s.direccion,
                    Distancia_Evento: formatDist(s.latitud, s.longitud),
                    Total_Procesos_BIA: pList.length,
                    Procesos_Criticos: pList.filter(p => normalizeCriticidad(p.criticidad) === 'Crítico').length,
                    Procesos_Esenciales: pList.filter(p => normalizeCriticidad(p.criticidad) === 'Esencial').length,
                    Procesos_Importantes: pList.filter(p => normalizeCriticidad(p.criticidad) === 'Importante').length,
                    Procesos_De_Apoyo: pList.filter(p => normalizeCriticidad(p.criticidad) === 'De Apoyo').length,
                    RTO_Critico: getMinRtoLabel(pList)
                };
            })
            : [{
                Estado: 'Ninguna sede impactada directamente',
                Sede: '-', Ciudad: '-', Direccion: '-', Distancia_Evento: '-',
                Total_Procesos_BIA: 0, Procesos_Criticos: 0, Procesos_Esenciales: 0, Procesos_Importantes: 0, Procesos_De_Apoyo: 0, RTO_Critico: '-'
            }];
        const wsSedes = createSafeSheet(sedesRows);
        wsSedes['!cols'] = [
            { wch: 22 }, { wch: 30 }, { wch: 16 }, { wch: 34 },
            { wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 14 }
        ];
        utils.book_append_sheet(wb, wsSedes, 'Sedes_Impactadas');

        // ── Hoja 4: Colaboradores en Zona de Riesgo (PII Anonimizado) ─────────
        const colabRows = affectedColaboradores.length > 0
            ? affectedColaboradores.map(c => ({
                Consecutivo: `Colaborador ${c.id}`,
                Fila_Excel: c.fila_excel || (c.id + 1),
                Compañia: c.compania || 'Colmédica',
                Jerarquia_Gerencia: c.gerencia || '',
                Modalidad_Trabajo: c.modalidad || 'Presencial',
                Direccion: c.direccion || '',
                Ciudad_Detectada: c.ciudad || '',
                Sede_Mas_Cercana: c.sede_nombre || ''
            }))
            : [{
                Consecutivo: 'Sin colaboradores en zona afectada (o sin Excel cargado)',
                Fila_Excel: '', Compañia: '', Jerarquia_Gerencia: '', Modalidad_Trabajo: '', Direccion: '', Ciudad_Detectada: '', Sede_Mas_Cercana: ''
            }];
        const wsColab = createSafeSheet(colabRows);
        wsColab['!cols'] = [{ wch: 18 }, { wch: 12 }, { wch: 24 }, { wch: 28 }, { wch: 18 }, { wch: 40 }, { wch: 18 }, { wch: 28 }];
        utils.book_append_sheet(wb, wsColab, 'Colaboradores_Afectados');

        // ── Hoja 5: Ubicaciones Externas / Terceros (Referencia BIA) ──────────
        const extRows = externalRefProcesses.map(e => ({
            Ubicacion_Externa_Ref: e.ubicacion_externa,
            Compañia: e.compania,
            Proceso: e.proceso,
            Subproceso: e.subproceso,
            Categoria_Criticidad: e.criticidad,
            RTO_Subproceso: e.rto,
            MTPD_Proceso: e.mtpd
        }));
        if (extRows.length > 0) {
            const wsExt = createSafeSheet(extRows);
            wsExt['!cols'] = [{ wch: 34 }, { wch: 14 }, { wch: 30 }, { wch: 38 }, { wch: 18 }, { wch: 14 }, { wch: 16 }];
            utils.book_append_sheet(wb, wsExt, 'Ubicaciones_Externas_Ref');
        }

        // ── Hoja 6: Red de Apoyo Cercana (Si existe) ──────────────────────────
        if (Array.isArray(infrastructurePoints) && infrastructurePoints.length > 0) {
            const infraRows = infrastructurePoints.slice(0, 25).map(p => ({
                Tipo: p.type === 'police' ? 'Policía' : (p.type === 'fire_station' ? 'Bomberos' : 'Salud'),
                Nombre_Entidad: p.name,
                Telefono: p.phone || p.telefono || 'Sin tel.',
                Direccion: p.address || p.direccion || '-',
                Distancia_Evento: formatDist(p.lat, p.lon)
            }));
            const wsInfra = createSafeSheet(infraRows);
            wsInfra['!cols'] = [{ wch: 14 }, { wch: 42 }, { wch: 22 }, { wch: 36 }, { wch: 16 }];
            utils.book_append_sheet(wb, wsInfra, 'Red_Apoyo_Cercana');
        }

        const dateTag = new Date().toISOString().split('T')[0];
        writeFile(wb, `SGCN_Afectacion_BIA_${dateTag}.xlsx`);
    } catch (err) {
        console.error('Error exportando Excel de afectación:', err);
        alert('Error al generar el libro Excel de afectación: ' + err.message);
    }
};
