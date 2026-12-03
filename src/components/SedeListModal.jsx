import React, { useState, useMemo } from 'react';
import { getCriticidadColors, getExternalReferenceProcesses, getMinRtoLabel, normalizeCriticidad } from '../utils/biaUtils';

/**
 * SedeListModal — Directorio de Sedes con Procesos Críticos (BIA — RTO / MTPD)
 * y pestaña de referencia para Ubicaciones Externas / Terceros.
 */
const SedeListModal = ({ sedes, procesos, onClose }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedSedeId, setExpandedSedeId] = useState(null);
    const [activeTab, setActiveTab] = useState('sedes'); // 'sedes' | 'externas'

    const sedesList = sedes || [];
    const filtered = sedesList.filter(s =>
        s.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.ciudad.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.procesos && s.procesos.some(p =>
            p.proceso.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.subproceso.toLowerCase().includes(searchTerm.toLowerCase())
        ))
    );

    const externalProcesses = useMemo(
        () => getExternalReferenceProcesses(procesos || [], sedes || []),
        [procesos, sedes]
    );

    const filteredExternal = externalProcesses.filter(e =>
        !searchTerm.trim() ||
        e.ubicacion_externa.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.proceso.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.subproceso.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            zIndex: 9999,
            padding: '20px'
        }}>
            <div style={{
                background: 'white',
                width: '100%',
                maxWidth: '1150px',
                maxHeight: '90vh',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            }} className="modal-content">

                {/* Header */}
                <div style={{
                    background: '#0f172a',
                    padding: '1.15rem 1.75rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    color: 'white'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontSize: '1.5rem' }}>📖</span>
                        <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>
                            Directorio de Sedes y Procesos (RTO / MTPD)
                        </h2>
                    </div>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.8rem', cursor: 'pointer', color: 'rgba(255,255,255,0.7)' }}>&times;</button>
                </div>

                {/* Tabs */}
                <div style={{ display: 'flex', background: '#1e293b', borderBottom: '1px solid #334155', padding: '0 1.5rem' }}>
                    <button
                        onClick={() => setActiveTab('sedes')}
                        style={{
                            padding: '10px 18px', background: 'none', border: 'none', cursor: 'pointer',
                            color: activeTab === 'sedes' ? '#38bdf8' : '#94a3b8',
                            borderBottom: activeTab === 'sedes' ? '2px solid #38bdf8' : '2px solid transparent',
                            fontWeight: 700, fontSize: '0.85rem'
                        }}
                    >
                        🏢 Sedes Colmédica ({sedes.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('externas')}
                        style={{
                            padding: '10px 18px', background: 'none', border: 'none', cursor: 'pointer',
                            color: activeTab === 'externas' ? '#38bdf8' : '#94a3b8',
                            borderBottom: activeTab === 'externas' ? '2px solid #38bdf8' : '2px solid transparent',
                            fontWeight: 700, fontSize: '0.85rem'
                        }}
                    >
                        🔗 Ubicaciones Externas / Referencia ({externalProcesses.length})
                    </button>
                </div>

                {/* Buscador */}
                <div style={{ padding: '0.9rem 1.75rem', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <div style={{ position: 'relative' }}>
                        <input
                            type="text"
                            placeholder="Buscar por sede, ciudad, proceso o subproceso..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            style={{
                                width: '100%', padding: '0.65rem 1rem 0.65rem 2.4rem', borderRadius: '10px',
                                border: '1px solid #cbd5e1', fontSize: '0.9rem', color: '#1e293b', outline: 'none'
                            }}
                        />
                        <span style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }}>🔍</span>
                    </div>
                </div>

                {/* Contenido */}
                <div style={{ flex: 1, overflow: 'auto' }}>
                    {activeTab === 'sedes' ? (
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '850px' }}>
                            <thead style={{ position: 'sticky', top: 0, background: '#f1f5f9', zIndex: 10 }}>
                                <tr>
                                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left', color: '#475569', fontSize: '0.73rem', fontWeight: 800 }}>SEDE / UBICACIÓN</th>
                                    <th style={{ padding: '0.85rem 1rem', textAlign: 'center', color: '#475569', fontSize: '0.73rem', fontWeight: 800 }}>PROCESOS</th>
                                    <th style={{ padding: '0.85rem 1rem', textAlign: 'center', color: '#475569', fontSize: '0.73rem', fontWeight: 800 }}>RTO CRÍTICO</th>
                                    <th style={{ padding: '0.85rem 1rem', textAlign: 'center', color: '#475569', fontSize: '0.73rem', fontWeight: 800 }}>ESTADO</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(sede => {
                                    const pList = sede.procesos || [];
                                    const critCount = pList.filter(p => normalizeCriticidad(p.criticidad) === 'Crítico').length;
                                    const esCount = pList.filter(p => normalizeCriticidad(p.criticidad) === 'Esencial').length;
                                    const impCount = pList.filter(p => normalizeCriticidad(p.criticidad) === 'Importante').length;
                                    const apoCount = pList.filter(p => normalizeCriticidad(p.criticidad) === 'De Apoyo').length;
                                    const rtoCritico = getMinRtoLabel(pList);
                                    const isExpanded = expandedSedeId === sede.id;

                                    return (
                                        <React.Fragment key={sede.id}>
                                            <tr
                                                onClick={() => setExpandedSedeId(isExpanded ? null : sede.id)}
                                                style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer', background: isExpanded ? '#f8fafc' : 'white' }}
                                            >
                                                <td style={{ padding: '0.9rem 1rem', verticalAlign: 'middle' }}>
                                                    <div style={{ fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{isExpanded ? '▼' : '▶'}</span>
                                                        {sede.nombre}
                                                    </div>
                                                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px', paddingLeft: '18px' }}>
                                                        {sede.ciudad} — {sede.direccion}
                                                    </div>
                                                </td>
                                                <td style={{ padding: '0.9rem 1rem', textAlign: 'center', verticalAlign: 'middle' }}>
                                                    {pList.length === 0 ? (
                                                        <span style={{ color: '#94a3b8', fontSize: '0.78rem' }}>0</span>
                                                    ) : (
                                                        <div style={{ display: 'flex', justifyContent: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                                            <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.85rem', marginRight: '4px' }}>{pList.length}</span>
                                                            <span style={{ background: '#fee2e2', color: '#991b1b', padding: '1px 6px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 700 }} title="Crítico">C: {critCount}</span>
                                                            {esCount > 0 && <span style={{ background: '#ffedd5', color: '#9a3412', padding: '1px 6px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 700 }} title="Esencial">E: {esCount}</span>}
                                                            {impCount > 0 && <span style={{ background: '#fef9c3', color: '#854d0e', padding: '1px 6px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 700 }} title="Importante">I: {impCount}</span>}
                                                            {apoCount > 0 && <span style={{ background: '#dcfce7', color: '#166534', padding: '1px 6px', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 700 }} title="De Apoyo">A: {apoCount}</span>}
                                                        </div>
                                                    )}
                                                </td>
                                                <td style={{ padding: '0.9rem 1rem', textAlign: 'center', fontWeight: 700, fontSize: '0.82rem', color: (critCount > 0 || esCount > 0) ? '#dc2626' : '#334155' }}>
                                                    {rtoCritico}
                                                </td>
                                                <td style={{ padding: '0.9rem 1rem', textAlign: 'center', verticalAlign: 'middle' }}>
                                                    <span style={{
                                                        padding: '4px 8px', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 800,
                                                        backgroundColor: sede.status === 'affected' ? '#fee2e2' : (sede.status === 'nearby' ? '#ffedd5' : '#f0fdf4'),
                                                        color: sede.status === 'affected' ? '#b91c1c' : (sede.status === 'nearby' ? '#9a3412' : '#166534'),
                                                        border: `1px solid ${sede.status === 'affected' ? '#fecaca' : (sede.status === 'nearby' ? '#fed7aa' : '#bbf7d0')}`
                                                    }}>
                                                        {sede.status === 'affected' ? 'AFECTADA' : (sede.status === 'nearby' ? 'CERCANA' : 'OPERATIVA')}
                                                    </span>
                                                </td>
                                            </tr>

                                            {isExpanded && (
                                                <tr>
                                                    <td colSpan="4" style={{ padding: '0.75rem 1.5rem 1.25rem', background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                                        {pList.length === 0 ? (
                                                            <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Sin procesos cargados para esta sede. Cargue la plantilla Excel desde <strong>💾 Datos → Cargar Procesos (.xlsx)</strong>.</div>
                                                        ) : (
                                                            <div style={{ maxHeight: '260px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', background: 'white' }}>
                                                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                                                                    <thead>
                                                                        <tr style={{ background: '#f1f5f9', color: '#475569' }}>
                                                                            <th style={{ padding: '6px 10px', textAlign: 'left' }}>Compañía</th>
                                                                            <th style={{ padding: '6px 10px', textAlign: 'left' }}>Proceso</th>
                                                                            <th style={{ padding: '6px 10px', textAlign: 'left' }}>Subproceso</th>
                                                                            <th style={{ padding: '6px 10px', textAlign: 'center' }}>Criticidad</th>
                                                                            <th style={{ padding: '6px 10px', textAlign: 'center' }}>RTO</th>
                                                                            <th style={{ padding: '6px 10px', textAlign: 'center' }}>MTPD</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {pList.map((p, i) => {
                                                                            const cc = getCriticidadColors(p.criticidad);
                                                                            return (
                                                                                <tr key={`${sede.id}-p-${i}`} style={{ borderTop: '1px solid #f1f5f9' }}>
                                                                                    <td style={{ padding: '6px 10px', fontWeight: 600 }}>{p.compania}</td>
                                                                                    <td style={{ padding: '6px 10px' }}>{p.proceso}</td>
                                                                                    <td style={{ padding: '6px 10px', color: '#0f172a', fontWeight: 500 }}>{p.subproceso}</td>
                                                                                    <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                                                                                        <span style={{ background: cc.bg, color: cc.text, padding: '2px 7px', borderRadius: '10px', fontWeight: 700, fontSize: '0.7rem' }}>
                                                                                            {p.criticidad}
                                                                                        </span>
                                                                                    </td>
                                                                                    <td style={{ padding: '6px 10px', textAlign: 'center', fontWeight: 700 }}>{p.rto}</td>
                                                                                    <td style={{ padding: '6px 10px', textAlign: 'center', color: '#64748b' }}>{p.mtpd}</td>
                                                                                </tr>
                                                                            );
                                                                        })}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <div style={{ padding: '1rem 1.75rem' }}>
                            <p style={{ margin: '0 0 12px', fontSize: '0.83rem', color: '#64748b' }}>
                                Listado de referencia de procesos operados desde ubicaciones de terceros o externas (no georreferenciadas como sedes propias en el mapa):
                            </p>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', border: '1px solid #e2e8f0' }}>
                                <thead>
                                    <tr style={{ background: '#f1f5f9', color: '#334155' }}>
                                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Ubicación Externa / Ref.</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Compañía</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Proceso</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Subproceso</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>Criticidad</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>RTO</th>
                                        <th style={{ padding: '8px 10px', textAlign: 'center' }}>MTPD</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredExternal.map((e, i) => {
                                        const cc = getCriticidadColors(e.criticidad);
                                        return (
                                            <tr key={`ext-${i}`} style={{ borderTop: '1px solid #f1f5f9' }}>
                                                <td style={{ padding: '8px 10px', fontWeight: 700, color: '#0f172a' }}>{e.ubicacion_externa}</td>
                                                <td style={{ padding: '8px 10px', fontWeight: 600 }}>{e.compania}</td>
                                                <td style={{ padding: '8px 10px' }}>{e.proceso}</td>
                                                <td style={{ padding: '8px 10px' }}>{e.subproceso}</td>
                                                <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                                    <span style={{ background: cc.bg, color: cc.text, padding: '2px 7px', borderRadius: '10px', fontWeight: 700, fontSize: '0.7rem' }}>
                                                        {e.criticidad}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>{e.rto}</td>
                                                <td style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>{e.mtpd}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ padding: '0.85rem 1.75rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                    <div>Haga clic en cualquier sede para desplegar sus procesos (RTO / MTPD).</div>
                    <div>SGCN v2.1 — Gestión de Continuidad</div>
                </div>
            </div>
        </div>
    );
};

export default SedeListModal;
