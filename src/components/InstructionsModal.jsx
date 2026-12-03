import React, { useState } from 'react';

const InstructionsModal = ({ onClose }) => {
    const [activeSection, setActiveSection] = useState('monitoreo');

    const sections = {
        monitoreo: '🗺️ Capas y Monitoreo',
        herramientas: '📐 Geocercas y Distancias',
        reportes: '📊 Análisis y Reportes',
        emergencia: '🔒 Datos y Protocolos',
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(0,0,0,0.55)', display: 'flex', justifyContent: 'center',
            alignItems: 'center', zIndex: 10000
        }}>
            <div style={{
                background: '#f8fafc', borderRadius: '14px', width: '92%', maxWidth: '880px',
                boxShadow: '0 20px 50px rgba(0,0,0,0.25)', position: 'relative',
                maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden'
            }}>
                {/* Header */}
                <div style={{ background: '#0f172a', padding: '20px 25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ margin: 0, color: 'white', fontSize: '1.2rem' }}>📖 Manual de Uso — SGCN v2.1</h2>
                    <button onClick={onClose} style={{
                        background: 'none',
                        border: 'none',
                        color: 'white',
                        fontSize: '2rem',
                        cursor: 'pointer',
                        lineHeight: 1,
                        opacity: 0.7,
                        transition: 'opacity 0.2s',
                        padding: '5px'
                    }} onMouseOver={(e) => e.target.style.opacity = 1} onMouseOut={(e) => e.target.style.opacity = 0.7}>×</button>
                </div>

                {/* Tab Navigation */}
                <div style={{ display: 'flex', background: '#1e293b', borderBottom: '2px solid #334155', flexWrap: 'wrap' }}>
                    {Object.entries(sections).map(([key, label]) => (
                        <button
                            key={key}
                            onClick={() => setActiveSection(key)}
                            style={{
                                padding: '10px 20px', background: 'none', border: 'none',
                                color: activeSection === key ? '#38bdf8' : '#94a3b8',
                                borderBottom: activeSection === key ? '2px solid #38bdf8' : '2px solid transparent',
                                cursor: 'pointer', fontSize: '0.85rem', fontWeight: activeSection === key ? '700' : '400',
                                marginBottom: '-2px', transition: 'color 0.2s'
                            }}
                        >{label}</button>
                    ))}
                </div>

                {/* Body */}
                <div style={{ overflowY: 'auto', flex: 1, padding: '25px' }}>

                    {/* --- 1. CAPAS Y MONITOREO --- */}
                    {activeSection === 'monitoreo' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                            {[
                                { icon: '⚡', color: '#dc2626', title: 'Sismos en Tiempo Real (USGS)', desc: 'Monitoreo automático permanente en Colombia. Muestra alerta inmediata indicando la sede Colmédica más cercana, la distancia al epicentro y traza el círculo de impacto sísmico en un clic.' },
                                { icon: '🚑', color: '#059669', title: 'Red de Apoyo Nacional (13 Ciudades)', desc: 'Base local de 511 entidades oficiales (hospitales, clínicas, bomberos y Policía/CAI) en las 13 ciudades donde opera Colmédica.' },
                                { icon: '👥', color: '#7c3aed', title: 'Personal Georreferenciado (Anónimo)', desc: 'Geocodifica localmente direcciones colombianas desde el Excel de SAP (sin requerir columna de ciudad) y anonimiza los registros por consecutivo (Colaborador 1, 2... y Fila Excel).' },
                                { icon: '⚙️', color: '#c2410c', title: 'Procesos, RTO y MTPD por Sede', desc: 'Al cargar la plantilla de procesos en sesión, cada sede muestra su conteo de procesos, RTO Crítico y nivel de criticidad: 🔴 Crítico, 🟠 Esencial, 🟡 Importante y 🟢 De Apoyo.' },
                                { icon: '🔥', color: '#ea580c', title: 'Mapa de Calor', desc: 'Visualiza la concentración geográfica de colaboradores cargados como una capa de intensidad térmica sobre el mapa.' },
                                { icon: '☁️', color: '#0ea5e9', title: 'Clima y Radar de Lluvias', desc: 'Consulta la temperatura, velocidad del viento y condición meteorológica actual en cada sede junto con el radar de precipitaciones.' },
                                { icon: '🚗', color: '#f97316', title: 'Tráfico en Vivo (Waze)', desc: 'Visor integrado para consultar congestiones, cierres viales y movilidad en tiempo real.' },
                                { icon: '📰', color: '#2563eb', title: 'Sala de Noticias (📰 Noticias y Ayuda)', desc: 'Monitoreo de titulares en 6 categorías: Emergencias, Factores Sociales, Físico-Ambientales, Servicios Públicos, IT y Movilidad.' },
                            ].map(item => (
                                <div key={item.title} style={{ background: 'white', borderRadius: '10px', padding: '15px', display: 'flex', gap: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${item.color}` }}>
                                    <span style={{ fontSize: '1.6rem', flexShrink: 0 }}>{item.icon}</span>
                                    <div>
                                        <strong style={{ color: '#0f172a', fontSize: '0.93rem' }}>{item.title}</strong>
                                        <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* --- 2. GEOCERCAS Y DISTANCIAS --- */}
                    {activeSection === 'herramientas' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {[
                                { icon: '📍', color: '#7c3aed', title: 'Geocerca con Pines (Casco Convexo)', desc: 'Active el marcador en la barra derecha del mapa, coloque 3 o más pines alrededor del área de crisis y pulse "🔗 Conectar Pines y Crear Zona" para cerrar el polígono automáticamente.' },
                                { icon: '⬠', color: '#dc2626', title: 'Polígonos, Círculos y Rectángulos', desc: 'Dibuje una o múltiples zonas de impacto simultáneas en el mapa utilizando las herramientas de polígono libre, círculo o rectángulo.' },
                                { icon: '📏', color: '#0284c7', title: 'Tarjeta de Distancias y Regla de Rutas', desc: 'Al trazar una zona aparece abajo a la izquierda la tarjeta "📏 Distancia a Sedes" (toque cualquier sede para trazar su línea en km/m). También puede usar la herramienta de Línea (╱) para medir rutas calle por calle.' },
                                { icon: '📐', color: '#f59e0b', title: 'Radio de Sedes Cercanas Configurable', desc: 'En el panel "📝 Registro de Evento" puede ajustar el anillo naranja de sedes cercanas entre 500 m, 1 km, 2 km, 5 km o 10 km según la magnitud del evento.' },
                                { icon: '✏️', color: '#10b981', title: 'Edición y Borrado en 1 Clic', desc: 'Use el icono ✏️ para mover vértices en tiempo real y pulse "✅ Terminar Edición y Guardar". Para limpiar el mapa rápidamente, pulse "🗑️ Borrar Zona(s) del Mapa".' },
                                { icon: '⚙️', color: '#c2410c', title: 'Detección Automática de Procesos Impactados', desc: 'Al marcar una zona sobre sedes, se despliega automáticamente el detalle de procesos que pueden interrumpirse, priorizado por Zona Directa → Nivel de Criticidad → RTO, con filtros rápidos.' },
                            ].map(item => (
                                <div key={item.title} style={{ background: 'white', borderRadius: '10px', padding: '16px', display: 'flex', gap: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${item.color}` }}>
                                    <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
                                    <div>
                                        <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{item.title}</strong>
                                        <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* --- 3. ANÁLISIS Y REPORTES --- */}
                    {activeSection === 'reportes' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {[
                                { icon: '📥', color: '#10b981', title: 'Reporte PDF Ejecutivo (Filtro Crítico y Esencial)', desc: 'Genera el documento PDF con mapa limpio, estadísticas, gráficas, tabla de sedes con distancia al evento, procesos posiblemente afectados con criticidad Crítico o Esencial (RTO y MTPD), colaboradores anonimizados y red de apoyo.' },
                                { icon: '📊', color: '#166534', title: 'Excel de Afectación (.xlsx — Tablas Dinámicas)', desc: 'Descarga un libro multipestaña listo para Tablas Dinámicas en Excel con: Resumen del Evento, todos los Procesos afectados (con RTO numérico), Sedes Impactadas, Colaboradores (anónimos), Ubicaciones Externas de referencia y Red de Apoyo.' },
                                { icon: '📈', color: '#2563eb', title: 'Panel Unificado de Análisis y Métricas', desc: 'Desde "📊 Métricas" visualice: % de Continuidad Operativa, Impacto por Ciudad, Estado Sedes Bogotá (17), Criticidad, Procesos por Nivel de Criticidad y Compañía, Distribución de Personal y Eventos Registrados.' },
                                { icon: '📖', color: '#0f172a', title: 'Directorio de Sedes y Ubicaciones Externas', desc: 'En "🗺️ Capas → Ver Directorio de Sedes" consulte las 30 sedes, despliegue sus procesos con RTO/MTPD y revise la pestaña de Ubicaciones Externas / Terceros como referencia.' },
                            ].map(item => (
                                <div key={item.title} style={{ background: 'white', borderRadius: '10px', padding: '16px', display: 'flex', gap: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${item.color}` }}>
                                    <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
                                    <div>
                                        <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{item.title}</strong>
                                        <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* --- 4. DATOS Y PROTOCOLOS --- */}
                    {activeSection === 'emergencia' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div style={{ background: 'white', padding: '18px', borderRadius: '10px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
                                <h3 style={{ color: '#dc2626', marginTop: 0, fontSize: '1rem' }}>🚨 Flujo Rápido de Análisis de Crisis</h3>
                                <ol style={{ paddingLeft: '20px', color: '#475569', fontSize: '0.84rem', lineHeight: 1.7, marginBottom: 0 }}>
                                    <li>Desde <strong>💾 Datos</strong>, cargue su archivo local de <strong>⚙️ Cargar Procesos</strong> y/o <strong>📤 Cargar Personal</strong> (puede descargar las plantillas Excel de guía ahí mismo).</li>
                                    <li>Si ocurre un sismo en Colombia, pulse <strong>"📍 Activar Capa y Evaluar Afectación"</strong> en la alerta automática; para otros eventos, trace el polígono en el mapa y ajuste el <strong>Radio de Sedes Cercanas</strong>.</li>
                                    <li>Revise la tabla de <strong>Sedes y Procesos Impactados</strong> (con <strong>Nivel de Criticidad</strong>, <strong>RTO Crítico</strong>, RTO y MTPD).</li>
                                    <li>Descargue el <strong>📥 Informe PDF</strong> (incluye procesos Crítico y Esencial) y/o el <strong>📊 Excel (.xlsx)</strong> para Tablas Dinámicas.</li>
                                </ol>
                            </div>
                            <div style={{ background: 'white', padding: '18px', borderRadius: '10px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
                                <h3 style={{ color: '#7c3aed', marginTop: 0, fontSize: '1rem' }}>🔒 Seguridad de la Información y Privacidad (PII)</h3>
                                <div style={{ marginBottom: '12px' }}>
                                    <strong style={{ color: '#334155', fontSize: '0.85rem' }}>📤 Personal (Excel SAP):</strong>
                                    <p style={{ color: '#475569', fontSize: '0.81rem', lineHeight: 1.5, margin: '4px 0 0 0' }}>
                                        Se descartan Nombres, Cédula, ID SAP, Celular y Correo. Solo se conserva <code>Colaborador #</code>, <code>Fila Excel</code>, Compañía, Jerarquía/Gerencia y Dirección geocodificada localmente para cruce manual con su archivo local.
                                    </p>
                                </div>
                                <div style={{ marginBottom: '12px' }}>
                                    <strong style={{ color: '#334155', fontSize: '0.85rem' }}>⚙️ Procesos (RTO / MTPD):</strong>
                                    <p style={{ color: '#475569', fontSize: '0.81rem', lineHeight: 1.5, margin: '4px 0 0 0' }}>
                                        Ningún proceso corporativo viene embebido en la app; se cargan exclusivamente en memoria de sesión (<code>sessionStorage</code>) desde su PC.
                                    </p>
                                </div>
                                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px' }}>
                                    <strong style={{ color: '#dc2626', fontSize: '0.83rem' }}>🗑️ Limpieza y Timeout (30 min):</strong>
                                    <p style={{ color: '#7f1d1d', fontSize: '0.79rem', margin: '4px 0 0 0', lineHeight: 1.45 }}>
                                        Use <strong>Limpiar Personal</strong>, <strong>Limpiar Procesos</strong> y <strong>Borrar Historial</strong> al terminar. Al cerrar la pestaña o tras 30 min de inactividad, toda la sesión se borra automáticamente.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ padding: '14px 25px', borderTop: '1px solid #e2e8f0', textAlign: 'right', background: 'white' }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: '#0f172a', color: 'white', border: 'none',
                            padding: '10px 28px', borderRadius: '8px', cursor: 'pointer',
                            fontWeight: '600', fontSize: '0.9rem'
                        }}
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InstructionsModal;
