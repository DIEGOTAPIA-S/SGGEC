import React, { useRef, useState } from 'react';
import { deleteEventos } from '../../services/eventoService';
import {
    validateExcelFile,
    downloadColaboradoresTemplate,
    downloadProcesosTemplate,
    parseColaboradoresArrayBuffer,
    parseProcesosArrayBuffer,
} from '../../utils/excelHandlers';

/**
 * DataTab — Panel de carga local de datos (Personal y Procesos), reportes e historial.
 * La lógica de lectura/generación de Excel vive modularizada en src/utils/excelHandlers.js.
 */
const DataTab = ({
    sedes = [],
    zones = [],
    bufferRadiusKm = 2,
    onColaboradoresLoaded,
    onClearColaboradores,
    affectedSedes,
    nearbySedes,
    affectedColaboradores,
    colaboradoresCount = 0,
    procesos = [],
    onProcesosLoaded,
    onClearProcesos,
    onShowHistory,
    onSave,
    onGenerateReport,
    onExportExcel,
}) => {
    const fileInputRef = useRef(null);
    const biaInputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [uploadingBia, setUploadingBia] = useState(false);

    const handleBiaFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const check = validateExcelFile(file);
        if (!check.ok) {
            alert(check.error);
            if (biaInputRef.current) biaInputRef.current.value = '';
            return;
        }

        setUploadingBia(true);
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const parsed = parseProcesosArrayBuffer(evt.target.result);
                if (parsed.length === 0) {
                    alert('❌ No se encontraron procesos válidos. Verifique las columnas de la plantilla.');
                    return;
                }
                if (onProcesosLoaded) onProcesosLoaded(parsed);
                alert(`✅ Procesos cargados: ${parsed.length}`);
            } catch (err) {
                alert('❌ Error leyendo el archivo de procesos: ' + err.message);
            } finally {
                setUploadingBia(false);
                if (biaInputRef.current) biaInputRef.current.value = '';
            }
        };
        reader.onerror = () => {
            alert('❌ Error leyendo el archivo.');
            setUploadingBia(false);
        };
        reader.readAsArrayBuffer(file);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const check = validateExcelFile(file);
        if (!check.ok) {
            alert(check.error);
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
        }

        setUploading(true);
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const { parsedColaboradores, geocodedByAddressCount } = parseColaboradoresArrayBuffer(evt.target.result, sedes);
                if (onColaboradoresLoaded) onColaboradoresLoaded(parsedColaboradores);
                alert(
                    `✅ Personal Cargado y Georreferenciado Exitosamente\n\n` +
                    `• Total registros procesados: ${parsedColaboradores.length}\n` +
                    `• Direcciones estandarizadas y ubicadas localmente: ${geocodedByAddressCount}\n` +
                    `• Privacidad (PII): Nombres, Cédula, ID SAP, Celular y Correo fueron descartados. Cada registro se identifica por su consecutivo (Colaborador 1, 2... y Fila de Excel) para cruce manual con su archivo local.`
                );
            } catch (error) {
                alert('❌ Error procesando el archivo Excel localmente: ' + error.message);
            } finally {
                setUploading(false);
                if (fileInputRef.current) fileInputRef.current.value = '';
            }
        };
        reader.onerror = () => {
            alert('❌ Error leyendo el archivo.');
            setUploading(false);
        };
        reader.readAsArrayBuffer(file);
    };

    const hasSedeImpact = affectedSedes.length > 0 || nearbySedes.length > 0 || affectedColaboradores.length > 0;
    const hasZones = zones && zones.length > 0;
    const boxBg = hasSedeImpact ? '#ffe4e6' : (hasZones ? '#fffbeb' : '#f0f9ff');
    const boxBorder = hasSedeImpact ? '#fca5a5' : (hasZones ? '#fde68a' : '#bae6fd');
    const titleColor = hasSedeImpact ? '#b91c1c' : (hasZones ? '#b45309' : '#0369a1');
    const textColor = hasSedeImpact ? '#7f1d1d' : (hasZones ? '#78350f' : '#0c4a6e');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <input type="file" accept=".xlsx, .xls" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileChange} />
            <input type="file" accept=".xlsx, .xls" ref={biaInputRef} style={{ display: 'none' }} onChange={handleBiaFileChange} />

            {/* PASO 1: CARGA DE DATOS (PERSONAL Y PROCESOS) */}
            <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: '8px' }}>
                    1. Carga de Datos (Excel)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {/* Columna Personal */}
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a' }}>👥 Personal</span>
                            {colaboradoresCount > 0 && (
                                <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.68rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px' }}>
                                    {colaboradoresCount}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            style={{ width: '100%', padding: '8px 6px', borderRadius: '7px', border: 'none', background: '#2563eb', color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                        >
                            <span>{uploading ? '⏳' : '📤'}</span>
                            <span>{uploading ? 'Cargando...' : 'Cargar'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={downloadColaboradoresTemplate}
                            style={{ width: '100%', padding: '7px 6px', borderRadius: '7px', border: '1px dashed #94a3b8', background: 'white', color: '#334155', cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                        >
                            <span>📋</span>
                            <span>Plantilla</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (colaboradoresCount === 0) {
                                    alert('No hay personal cargado en memoria.');
                                    return;
                                }
                                if (confirm('⚠️ ¿Estás seguro de LIMPIAR el personal en memoria?\n\nEl mapa dejará de mostrar sus ubicaciones.')) {
                                    if (onClearColaboradores) onClearColaboradores();
                                    alert('✅ Personal limpiado de la memoria.');
                                }
                            }}
                            style={{ width: '100%', padding: '7px 6px', borderRadius: '7px', border: '1px solid #fca5a5', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem', opacity: colaboradoresCount > 0 ? 1 : 0.55, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                        >
                            <span>🗑️</span>
                            <span>Limpiar</span>
                        </button>
                    </div>

                    {/* Columna Procesos */}
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a' }}>⚙️ Procesos</span>
                            {procesos.length > 0 && (
                                <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.68rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px' }}>
                                    {procesos.length}
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => biaInputRef.current?.click()}
                            disabled={uploadingBia}
                            style={{ width: '100%', padding: '8px 6px', borderRadius: '7px', border: 'none', background: '#2563eb', color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                        >
                            <span>{uploadingBia ? '⏳' : '📤'}</span>
                            <span>{uploadingBia ? 'Leyendo...' : 'Cargar'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={downloadProcesosTemplate}
                            style={{ width: '100%', padding: '7px 6px', borderRadius: '7px', border: '1px dashed #94a3b8', background: 'white', color: '#334155', cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                        >
                            <span>📋</span>
                            <span>Plantilla</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (procesos.length === 0) {
                                    alert('No hay procesos cargados en memoria.');
                                    return;
                                }
                                if (confirm('⚠️ ¿Estás seguro de LIMPIAR los procesos cargados en memoria?')) {
                                    if (onClearProcesos) onClearProcesos();
                                    alert('✅ Procesos limpiados de la memoria.');
                                }
                            }}
                            style={{ width: '100%', padding: '7px 6px', borderRadius: '7px', border: '1px solid #fca5a5', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem', opacity: procesos.length > 0 ? 1 : 0.55, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                        >
                            <span>🗑️</span>
                            <span>Limpiar</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* PASO 2: REPORTES Y EXPORTACIÓN */}
            <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: '8px' }}>
                    2. Reportes y Exportación
                </div>
                <div style={{ padding: '14px', background: boxBg, borderRadius: '10px', border: `1px solid ${boxBorder}` }}>
                    <h5 style={{ margin: '0 0 8px', color: titleColor, display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.95rem' }}>
                        {hasSedeImpact ? '🚨 Zona de Riesgo Activa' : (hasZones ? '⚠️ Zona Marcada (Sin Sedes en Polígono)' : '📄 Generación de Informes')}
                    </h5>
                    <div style={{ fontSize: '0.84rem', marginBottom: '10px', color: textColor }}>
                        <div style={{ marginBottom: '3px' }}>🗺️ <strong>{zones ? zones.length : 0}</strong> Zonas trazadas en mapa</div>
                        <div style={{ marginBottom: '3px' }}>🏢 <strong>{affectedSedes.length}</strong> Sedes directas / <strong>{nearbySedes.length}</strong> Cercanas (&lt;{bufferRadiusKm < 1 ? `${bufferRadiusKm * 1000}m` : `${bufferRadiusKm}km`})</div>
                        <div style={{ marginBottom: '3px' }}>⚙️ <strong>{procesos.length}</strong> Procesos cargados</div>
                        <div>👥 <strong>{affectedColaboradores.length}</strong> Colaboradores en zona trazada</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <button onClick={() => onSave()} style={{ background: '#3b82f6', color: 'white', padding: '9px', borderRadius: '7px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem' }}>
                            💾 Guardar Evento
                        </button>
                        <button onClick={() => onGenerateReport({ includeColaboradoresList: true })} style={{ background: '#10b981', color: 'white', padding: '9px', borderRadius: '7px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem' }}>
                            📥 Generar PDF
                        </button>
                    </div>
                    {onExportExcel && (
                        <button
                            type="button"
                            onClick={onExportExcel}
                            style={{ width: '100%', marginTop: '8px', background: '#166534', color: 'white', padding: '9px', borderRadius: '7px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem' }}
                        >
                            📊 Excel de Afectación (.xlsx — Tabla Dinámica)
                        </button>
                    )}
                </div>
            </div>

            {/* PASO 3: HISTORIAL DE EVENTOS */}
            <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: '8px' }}>
                    3. Historial de Sesión
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                        type="button"
                        onClick={onShowHistory}
                        style={{ padding: '9px 8px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', color: '#334155', cursor: 'pointer', fontWeight: 600, fontSize: '0.78rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                        <span>📜</span>
                        <span>Ver Historial</span>
                    </button>
                    <button
                        type="button"
                        onClick={async () => {
                            if (confirm('⚠️ ¿Estás seguro de BORRAR el historial de eventos?\n\nEsto limpiará el mapa de marcas y polígonos.')) {
                                try {
                                    await deleteEventos();
                                    alert('✅ Historial de eventos eliminado.');
                                    window.location.reload();
                                } catch {
                                    alert('Error eliminando historial.');
                                }
                            }
                        }}
                        style={{ padding: '9px 8px', borderRadius: '8px', border: '1px solid #fca5a5', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', fontWeight: 600, fontSize: '0.78rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                        <span>🗑️</span>
                        <span>Borrar Historial</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DataTab;
