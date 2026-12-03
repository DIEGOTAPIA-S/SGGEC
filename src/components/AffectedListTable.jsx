import React, { useState, useMemo } from 'react';
import { getImpactedProcesses, getCriticidadColors, getMinRtoLabel, normalizeCriticidad } from '../utils/biaUtils';

const AffectedListTable = ({ affectedSedes, nearbySedes, onExportExcel }) => {
    const [critFilter, setCritFilter] = useState('TODOS');
    const [companyFilter, setCompanyFilter] = useState('TODAS');
    const [searchText, setSearchText] = useState('');

    // Combine sedes with status flags
    const allSedes = [
        ...(affectedSedes || []).map(s => ({ ...s, _status: 'Afectada', _bgColor: '#fee2e2', _textColor: '#991b1b', _borderColor: '#fecaca' })),
        ...(nearbySedes || []).map(s => ({ ...s, _status: 'Cercana', _bgColor: '#fef3c7', _textColor: '#92400e', _borderColor: '#fde68a' }))
    ];

    const impactedProcesses = useMemo(
        () => getImpactedProcesses(affectedSedes || [], nearbySedes || []),
        [affectedSedes, nearbySedes]
    );

    const companies = useMemo(() => {
        const set = new Set(impactedProcesses.map(p => p.compania).filter(Boolean));
        return Array.from(set).sort();
    }, [impactedProcesses]);

    const filteredProcesses = useMemo(() => {
        return impactedProcesses.filter(p => {
            if (critFilter !== 'TODOS' && p.criticidad !== critFilter) return false;
            if (companyFilter !== 'TODAS' && p.compania !== companyFilter) return false;
            if (searchText.trim()) {
                const q = searchText.toLowerCase();
                return (
                    p.proceso.toLowerCase().includes(q) ||
                    p.subproceso.toLowerCase().includes(q) ||
                    p.sede_nombre.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [impactedProcesses, critFilter, companyFilter, searchText]);

    if (allSedes.length === 0) {
        return (
            <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                No hay sedes ni procesos impactados en el polígono actual.
            </div>
        );
    }

    const critCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'Crítico').length;
    const esCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'Esencial').length;
    const impCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'Importante').length;
    const apoCount = impactedProcesses.filter(p => normalizeCriticidad(p.criticidad) === 'De Apoyo').length;

    return (
        <div style={{ background: 'transparent', padding: '10px 0', marginBottom: '20px' }}>
            {/* ── SECCIÓN 1: SEDES IMPACTADAS ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a', fontWeight: 700 }}>
                    📋 Detalle de Sedes Impactadas ({allSedes.length})
                </h3>
                {onExportExcel && (
                    <button
                        type="button"
                        onClick={onExportExcel}
                        style={{
                            background: '#059669', color: 'white', border: 'none',
                            padding: '8px 16px', borderRadius: '8px', cursor: 'pointer',
                            fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px',
                            boxShadow: '0 2px 6px rgba(5,150,105,0.25)'
                        }}
                    >
                        📊 Descargar Excel de Afectación (.xlsx — Tabla Dinámica)
                    </button>
                )}
            </div>

            <div style={{ overflowX: 'auto', marginBottom: '28px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', minWidth: '750px' }}>
                    <thead>
                        <tr style={{ background: '#f8fafc', color: '#475569', textTransform: 'uppercase', fontSize: '0.73rem', letterSpacing: '0.05em' }}>
                            <th style={{ padding: '10px 14px', textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>Estado</th>
                            <th style={{ padding: '10px 14px', textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>Sede / Ubicación</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center', borderBottom: '2px solid #e2e8f0' }}>Procesos</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center', borderBottom: '2px solid #e2e8f0' }}>Nivel de Criticidad</th>
                            <th style={{ padding: '10px 14px', textAlign: 'center', borderBottom: '2px solid #e2e8f0' }}>RTO Crítico</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allSedes.map((sede) => {
                            const pList = sede.procesos || [];
                            const sCrit = pList.filter(p => normalizeCriticidad(p.criticidad) === 'Crítico').length;
                            const sEs = pList.filter(p => normalizeCriticidad(p.criticidad) === 'Esencial').length;
                            const sImp = pList.filter(p => normalizeCriticidad(p.criticidad) === 'Importante').length;
                            const sApo = pList.filter(p => normalizeCriticidad(p.criticidad) === 'De Apoyo').length;
                            const rtoCritico = getMinRtoLabel(pList);
                            return (
                                <tr key={sede.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                                        <span style={{
                                            padding: '4px 10px', borderRadius: '20px', fontSize: '0.73rem', fontWeight: 700,
                                            background: sede._bgColor, color: sede._textColor, border: `1px solid ${sede._borderColor}`,
                                            whiteSpace: 'nowrap'
                                        }}>
                                            {sede._status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.93rem' }}>{sede.nombre}</div>
                                        <div style={{ color: '#64748b', fontSize: '0.82rem' }}>{sede.ciudad} — {sede.direccion}</div>
                                    </td>
                                    <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}>
                                        {pList.length}
                                    </td>
                                    <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                        {pList.length === 0 ? (
                                            <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>Sin cargar</span>
                                        ) : (
                                            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                <span style={{ background: '#fee2e2', color: '#991b1b', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>Crítico: {sCrit}</span>
                                                {sEs > 0 && <span style={{ background: '#ffedd5', color: '#9a3412', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>Esencial: {sEs}</span>}
                                                {sImp > 0 && <span style={{ background: '#fef9c3', color: '#854d0e', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>Importante: {sImp}</span>}
                                                {sApo > 0 && <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>De Apoyo: {sApo}</span>}
                                            </div>
                                        )}
                                    </td>
                                    <td style={{ padding: '12px 14px', textAlign: 'center', fontWeight: 700, color: (sCrit > 0 || sEs > 0) ? '#dc2626' : '#334155', whiteSpace: 'nowrap' }}>
                                        {rtoCritico}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* ── SECCIÓN 2: PROCESOS QUE PUEDEN INTERRUMPIRSE (RTO / MTPD) ── */}
            {impactedProcesses.length === 0 ? (
                <div style={{
                    padding: '16px 20px',
                    background: '#f8fafc',
                    border: '1px dashed #cbd5e1',
                    borderRadius: '10px',
                    color: '#475569',
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    <span style={{ fontSize: '1.2rem' }}>🔒</span>
                    <span>
                        <strong>Sin matriz de procesos cargada en sesión.</strong> Por seguridad de la información, cargue su plantilla desde <strong>💾 Datos → Cargar Procesos (.xlsx)</strong> para analizar qué procesos pueden interrumpirse, su nivel de criticidad, RTO y MTPD.
                    </span>
                </div>
            ) : (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', marginBottom: '12px' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a', fontWeight: 700 }}>
                                ⚙️ Procesos que Pueden Interrumpirse (RTO / MTPD)
                            </h3>
                            <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                                Total: <strong>{impactedProcesses.length}</strong> subprocesos · 🔴 Crítico: <strong>{critCount}</strong> · 🟠 Esencial: <strong>{esCount}</strong> · 🟡 Importante: <strong>{impCount}</strong> · 🟢 De Apoyo: <strong>{apoCount}</strong>
                            </p>
                        </div>

                        {/* Filtros rápidos */}
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                            {[
                                { id: 'TODOS', label: `Todos (${impactedProcesses.length})`, activeBg: '#0f172a' },
                                { id: 'Crítico', label: `🔴 Crítico (${critCount})`, activeBg: '#dc2626' },
                                { id: 'Esencial', label: `🟠 Esencial (${esCount})`, activeBg: '#c2410c' },
                                { id: 'Importante', label: `🟡 Importante (${impCount})`, activeBg: '#ca8a04' },
                                { id: 'De Apoyo', label: `🟢 De Apoyo (${apoCount})`, activeBg: '#16a34a' },
                            ].map(btn => (
                                <button
                                    key={btn.id}
                                    type="button"
                                    onClick={() => setCritFilter(btn.id)}
                                    style={{
                                        padding: '5px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                                        cursor: 'pointer', border: '1px solid #cbd5e1',
                                        background: critFilter === btn.id ? btn.activeBg : 'white',
                                        color: critFilter === btn.id ? 'white' : '#475569'
                                    }}
                                >
                                    {btn.label}
                                </button>
                            ))}

                            {companies.length > 1 && (
                                <select
                                    value={companyFilter}
                                    onChange={(e) => setCompanyFilter(e.target.value)}
                                    style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.76rem', fontWeight: 600 }}
                                >
                                    <option value="TODAS">Todas las compañías</option>
                                    {companies.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            )}

                            <input
                                type="text"
                                placeholder="🔍 Filtrar proceso..."
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.78rem', width: '170px' }}
                            />
                        </div>
                    </div>

                    <div style={{ overflowX: 'auto', maxHeight: '420px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', minWidth: '900px' }}>
                            <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                                <tr style={{ background: '#f1f5f9', color: '#334155', textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.04em' }}>
                                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>Sede / Estado</th>
                                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>Compañía</th>
                                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>Proceso</th>
                                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '2px solid #cbd5e1' }}>Subproceso</th>
                                    <th style={{ padding: '10px 10px', textAlign: 'center', borderBottom: '2px solid #cbd5e1' }}>Criticidad</th>
                                    <th style={{ padding: '10px 10px', textAlign: 'center', borderBottom: '2px solid #cbd5e1' }}>RTO</th>
                                    <th style={{ padding: '10px 10px', textAlign: 'center', borderBottom: '2px solid #cbd5e1' }}>MTPD</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProcesses.map((p) => {
                                    const critColors = getCriticidadColors(p.criticidad);
                                    const isDirect = p.estado_order === 1;
                                    return (
                                        <tr key={p.key} style={{ borderBottom: '1px solid #f1f5f9', background: 'white' }}>
                                            <td style={{ padding: '8px 10px', verticalAlign: 'middle' }}>
                                                <div style={{ fontWeight: 700, color: '#0f172a' }}>{p.sede_nombre.replace('Colmédica ', '')}</div>
                                                <span style={{
                                                    fontSize: '0.68rem', fontWeight: 700,
                                                    color: isDirect ? '#dc2626' : '#d97706'
                                                }}>
                                                    {isDirect ? '🔴 Afectación Directa' : '🟠 Sede Cercana'}
                                                </span>
                                            </td>
                                            <td style={{ padding: '8px 10px', fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>{p.compania}</td>
                                            <td style={{ padding: '8px 10px', color: '#334155', fontWeight: 600 }}>{p.proceso}</td>
                                            <td style={{ padding: '8px 10px', color: '#0f172a' }}>{p.subproceso}</td>
                                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                                <span style={{
                                                    padding: '3px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700,
                                                    background: critColors.bg, color: critColors.text, border: `1px solid ${critColors.border}`,
                                                    whiteSpace: 'nowrap'
                                                }}>
                                                    {p.criticidad}
                                                </span>
                                            </td>
                                            <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>{p.rto}</td>
                                            <td style={{ padding: '8px 10px', textAlign: 'center', color: '#475569', whiteSpace: 'nowrap' }}>{p.mtpd}</td>
                                        </tr>
                                    );
                                })}
                                {filteredProcesses.length === 0 && (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                                            No hay procesos que coincidan con los filtros seleccionados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AffectedListTable;
