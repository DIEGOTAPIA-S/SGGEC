/**
 * Utilidades puras para generación de plantillas y lectura segura de archivos Excel (.xlsx / .xls)
 * de Personal (SAP) y Procesos (RTO / MTPD). 100% en memoria del navegador.
 */
import { read, utils, writeFile } from 'xlsx';
import { geocodeColombianAddressLocal } from './colombianGeocoder';
import { parseProcesosRowsFromExcel } from './biaUtils';

const MAX_EXCEL_BYTES = 15 * 1024 * 1024; // 15 MB límite anti-DoS en memoria

export const validateExcelFile = (file) => {
    if (!file) return { ok: false, error: 'No se seleccionó ningún archivo.' };
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
        return { ok: false, error: '❌ Archivo no permitido: Solo se aceptan archivos Excel (.xlsx o .xls).' };
    }
    if (file.size > MAX_EXCEL_BYTES) {
        return { ok: false, error: '❌ El archivo excede el límite de seguridad de 15 MB.' };
    }
    return { ok: true };
};

export const downloadColaboradoresTemplate = () => {
    const sampleRows = [
        {
            Compañia: 'COLMEDICA',
            Cedula: '10000001',
            'ID SAP': '800001',
            Nombres: 'PEREZ GOMEZ JUAN CARLOS',
            Cargo: 'Analista de Operaciones',
            Jerarquia: 'Gerencia de Operaciones',
            Modalidad_Trabajo: 'Presencial',
            Ciudad: 'Bogotá',
            Direccion: 'Cl. 140 # 11-45 Apto 402 Torre B Barrio Cedritos',
            Celular: '3000000001',
            Correo: 'ejemplo1@colmedica.com',
            Contacto_Emergencia_Nombre: 'GOMEZ PEREZ ANA MARIA',
            Contacto_Emergencia_Telefono: '3100000001',
        },
        {
            Compañia: 'UMD',
            Cedula: '10000002',
            'ID SAP': '800002',
            Nombres: 'RODRIGUEZ LOPEZ MARIA FERNANDA',
            Cargo: 'Profesional de Salud',
            Jerarquia: 'Gerencia Médica',
            Modalidad_Trabajo: 'Híbrido',
            Ciudad: 'Villavicencio',
            Direccion: 'Cl 32 # 40A-31 Casa 5 Barrio Barzal Alto',
            Celular: '3000000002',
            Correo: 'ejemplo2@colmedica.com',
            Contacto_Emergencia_Nombre: 'LOPEZ RUIZ CARLOS ALBERTO',
            Contacto_Emergencia_Telefono: '3100000002',
        },
        {
            Compañia: 'ALIANSALUD',
            Cedula: '10000003',
            'ID SAP': '800003',
            Nombres: 'MARTINEZ DIAZ ANDRES FELIPE',
            Cargo: 'Ejecutivo Servicio al Cliente',
            Jerarquia: 'Gerencia Regional Antioquia',
            Modalidad_Trabajo: 'Remoto',
            Ciudad: 'Medellín',
            Direccion: 'Cra 43B # 14-44 Apto 301 Barrio El Poblado',
            Celular: '3000000003',
            Correo: 'ejemplo3@colmedica.com',
            Contacto_Emergencia_Nombre: 'DIAZ TORRES LAURA SOFIA',
            Contacto_Emergencia_Telefono: '3100000003',
        },
    ];
    const ws = utils.json_to_sheet(sampleRows);
    ws['!cols'] = [
        { wch: 15 }, { wch: 12 }, { wch: 10 }, { wch: 32 }, { wch: 26 },
        { wch: 28 }, { wch: 18 }, { wch: 16 }, { wch: 46 }, { wch: 14 },
        { wch: 28 }, { wch: 30 }, { wch: 24 },
    ];
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, 'Colaboradores_SAP');
    writeFile(wb, 'Plantilla_Colaboradores_SGCN.xlsx');
};

export const downloadProcesosTemplate = () => {
    const exampleRows = [
        {
            'Compañía': 'COLMEDICA',
            'Proceso': 'EJEMPLO - ATENCIÓN PRIORITARIA',
            'Subproceso': 'Autorizaciones Médicas Urgentes',
            'RTO Sub-Proceso': '1 hora',
            'MTPD del Proceso': '4 horas',
            'categoria de criticidad': 'Crítico',
            'Ubicación 1': 'Calle 63',
            'Ubicación 2': 'Calle 93',
            'Ubicación 3': '',
            'Ubicación 4': '',
        },
        {
            'Compañía': 'UMD',
            'Proceso': 'EJEMPLO - GESTIÓN OPERATIVA',
            'Subproceso': 'Agendamiento y Atención Presencial',
            'RTO Sub-Proceso': '4 horas',
            'MTPD del Proceso': '24 horas',
            'categoria de criticidad': 'Esencial',
            'Ubicación 1': 'Todas las sedes UMD',
            'Ubicación 2': '',
            'Ubicación 3': '',
            'Ubicación 4': '',
        },
        {
            'Compañía': 'ALIANSALUD',
            'Proceso': 'EJEMPLO - OPERACIONES',
            'Subproceso': 'Radicación y Validación Documental',
            'RTO Sub-Proceso': '24 horas',
            'MTPD del Proceso': '72 horas',
            'categoria de criticidad': 'Importante',
            'Ubicación 1': 'Plaza Central',
            'Ubicación 2': 'Salitre',
            'Ubicación 3': '',
            'Ubicación 4': '',
        },
        {
            'Compañía': 'COLMEDICA',
            'Proceso': 'EJEMPLO - GESTIÓN ADMINISTRATIVA',
            'Subproceso': 'Archivo y Soporte Documental',
            'RTO Sub-Proceso': '1 semana',
            'MTPD del Proceso': '2 semanas',
            'categoria de criticidad': 'De Apoyo',
            'Ubicación 1': 'Calle 93',
            'Ubicación 2': '',
            'Ubicación 3': '',
            'Ubicación 4': '',
        },
    ];
    const wsProcesos = utils.json_to_sheet(exampleRows);
    wsProcesos['!cols'] = [
        { wch: 15 }, { wch: 34 }, { wch: 36 }, { wch: 18 }, { wch: 18 },
        { wch: 24 }, { wch: 24 }, { wch: 22 }, { wch: 20 }, { wch: 20 },
    ];

    const guideRows = [
        { Campo: 'categoria de criticidad (valores válidos)', Valores_Aceptados: 'Crítico | Esencial | Importante | De Apoyo' },
        { Campo: 'RTO / MTPD (ejemplos de formato)', Valores_Aceptados: '1 hora | 2 horas | 4 horas | 8 horas | 24 horas | 48 horas | 72 horas | 5 días | 1 semana | 2 semanas | 1 mes' },
        { Campo: 'Ubicación masiva Centros Médicos', Valores_Aceptados: 'Todas las sedes UMD' },
        { Campo: 'Sedes válidas (Ubicación 1..4)', Valores_Aceptados: 'Calle 93 | Calle 63 | Bulevar | Plaza Central | Torre 122 Santa Bárbara | Cedritos | Salitre | Chapinero | CMC Alto Prado (Barranquilla) | Belaire | Bocagrande | Las Ramblas | Bucaramanga | Cali | Calle 185 | Chía | Colina Campestre | Country Park | Ibagué | Manizales | Medellín | Metrópolis | Multiplaza | Neiva | Pereira | Suba | Unicentro Occidente | Usaquén | Villavicencio | Yopal' },
        { Campo: 'Ubicaciones externas (solo referencia)', Valores_Aceptados: 'Cualquier ubicación de tercero (ej. Emtelco, Grupo ASD, Oficina Arizona, Call Center USC POS) se lista automáticamente como referencia sin pin en mapa.' },
    ];
    const wsGuia = utils.json_to_sheet(guideRows);
    wsGuia['!cols'] = [{ wch: 38 }, { wch: 110 }];

    const wb = utils.book_new();
    utils.book_append_sheet(wb, wsProcesos, 'Hoja1');
    utils.book_append_sheet(wb, wsGuia, 'Guia_Diligenciamiento');
    writeFile(wb, 'Plantilla_Procesos_SGCN.xlsx');
};

const getFieldFlexible = (row, candidates) => {
    const keys = Object.keys(row);
    for (const cand of candidates) {
        const normCand = cand.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
        const foundKey = keys.find((k) => {
            const normK = k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
            return normK === normCand || normK.includes(normCand);
        });
        if (foundKey !== undefined && row[foundKey] !== undefined && row[foundKey] !== null && String(row[foundKey]).trim() !== '') {
            return row[foundKey];
        }
    }
    return '';
};

export const parseColaboradoresArrayBuffer = (arrayBuffer, sedes = []) => {
    const data = new Uint8Array(arrayBuffer);
    const workbook = read(data, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const jsonData = utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (jsonData.length === 0) {
        throw new Error('El archivo Excel está vacío.');
    }

    let geocodedByAddressCount = 0;

    const parsedColaboradores = jsonData
        .map((row, idx) => {
            const hasAnyValue = Object.values(row).some((v) => v !== null && v !== undefined && String(v).trim() !== '');
            if (!hasAnyValue) return null;

            const consecutivo = idx + 1;
            const filaExcel = idx + 2;

            const rawDireccion = String(getFieldFlexible(row, ['Direccion', 'Dirección', 'Domicilio', 'Residencia'])).trim();
            const rawGerencia = String(getFieldFlexible(row, ['Jerarquia', 'Jerarquía', 'Gerencia', 'Dependencia', 'Vicepresidencia'])).trim();
            const rawArea = String(getFieldFlexible(row, ['Area', 'Área', 'Cargo', 'Posicion', 'Posición'])).trim();
            const rawCompania = String(getFieldFlexible(row, ['Compañia', 'Compañía', 'Compania', 'Empresa', 'Sociedad'])).trim();
            const rawModalidad = String(getFieldFlexible(row, ['Modalidad_Trabajo', 'Modalidad de Trabajo', 'Modalidad', 'Tipo Trabajo', 'Trabajo'])).trim() || 'Presencial';
            const rawSede = String(getFieldFlexible(row, ['Sede_Asignada', 'Sede', 'Centro'])).trim();
            const rawCiudad = String(getFieldFlexible(row, ['Ciudad', 'Municipio'])).trim();

            let lat = parseFloat(getFieldFlexible(row, ['latitud', 'lat', 'latitude']));
            let lon = parseFloat(getFieldFlexible(row, ['longitud', 'lon', 'lng', 'longitude']));
            let ciudadDetectada = rawCiudad;
            let direccionLimpia = rawDireccion;

            if ((Number.isNaN(lat) || Number.isNaN(lon) || !lat || !lon) && rawDireccion) {
                const geo = geocodeColombianAddressLocal(rawDireccion, `${rawCiudad} ${rawSede} ${rawGerencia}`, consecutivo);
                lat = geo.latitud;
                lon = geo.longitud;
                if (!ciudadDetectada) ciudadDetectada = geo.ciudad;
                direccionLimpia = geo.direccionLimpia;
                geocodedByAddressCount++;
            }

            // ANONIMIZACIÓN ESTRICTA PII: descarta Nombres, Cédula, ID SAP, Celular, Correo y Contacto de Emergencia
            const col = {
                id: consecutivo,
                fila_excel: filaExcel,
                identificacion: `Colaborador ${consecutivo} (Fila ${filaExcel})`,
                nombres: 'Colaborador',
                apellidos: `${consecutivo}`,
                cargo: 'Reservado (PII)',
                area: rawArea || rawGerencia || 'General',
                gerencia: rawGerencia || 'Sin gerencia',
                modalidad: rawModalidad,
                direccion: rawDireccion || direccionLimpia || 'Sin dirección',
                direccion_limpia: direccionLimpia || rawDireccion || '',
                telefono: 'Reservado (PII)',
                email: 'Reservado (PII)',
                compania: rawCompania || 'Colmédica',
                contacto_emergencia_nombre: 'Reservado (PII)',
                contacto_emergencia_telefono: 'Reservado (PII)',
                activo: true,
                ciudad: ciudadDetectada || 'Bogotá',
                latitud: !Number.isNaN(lat) ? lat : null,
                longitud: !Number.isNaN(lon) ? lon : null,
            };

            if (rawSede && sedes.length > 0) {
                const sedeName = rawSede.toLowerCase();
                let matchedSede = sedes.find((s) => {
                    const sn = s.nombre.toLowerCase();
                    return sn.includes(sedeName) || sedeName.includes(sn);
                });
                if (!matchedSede) {
                    matchedSede = sedes.find((s) => sedeName.includes(s.ciudad.toLowerCase()));
                }
                if (!matchedSede && col.latitud && col.longitud) {
                    let minDist = Infinity;
                    sedes.forEach((s) => {
                        const d = Math.pow(s.latitud - col.latitud, 2) + Math.pow(s.longitud - col.longitud, 2);
                        if (d < minDist) { minDist = d; matchedSede = s; }
                    });
                }
                if (matchedSede) {
                    col.sede_asignada = matchedSede.id;
                    col.sede_nombre = matchedSede.nombre;
                    col.ciudad = matchedSede.ciudad;
                }
            } else if (sedes.length > 0 && col.latitud && col.longitud) {
                let minDist = Infinity;
                let closestSede = null;
                sedes.forEach((s) => {
                    const d = Math.pow(s.latitud - col.latitud, 2) + Math.pow(s.longitud - col.longitud, 2);
                    if (d < minDist) { minDist = d; closestSede = s; }
                });
                if (closestSede) {
                    col.sede_asignada = closestSede.id;
                    col.sede_nombre = closestSede.nombre;
                    if (!rawCiudad) col.ciudad = closestSede.ciudad;
                }
            }

            return col;
        })
        .filter(Boolean);

    return { parsedColaboradores, geocodedByAddressCount };
};

export const parseProcesosArrayBuffer = (arrayBuffer) => {
    const data = new Uint8Array(arrayBuffer);
    const workbook = read(data, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const jsonData = utils.sheet_to_json(workbook.Sheets[sheetName]);
    return parseProcesosRowsFromExcel(jsonData);
};

