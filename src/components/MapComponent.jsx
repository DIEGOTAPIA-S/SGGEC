import { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, Polyline, Tooltip, useMap, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import * as turf from '@turf/turf';
import { normalIcon, dangerIcon, warningIcon } from '../utils/mapIcons';
import { getMinRtoLabel, normalizeCriticidad } from '../utils/biaUtils';
import MapDrawControl from './MapDrawControl';
import SearchControl from './SearchControl';

// Fix for default marker icon in React Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

// Internal component to handle programmatic map movements
const MapController = ({ focusLocation }) => {
    const map = useMap();
    useEffect(() => {
        if (focusLocation && focusLocation.coords) {
            map.flyTo(focusLocation.coords, focusLocation.zoom || 8, {
                animate: true,
                duration: 2
            });
        }
    }, [focusLocation, map]);
    return null;
};

// Guarda la posición y zoom del mapa en sessionStorage al moverse
// Al recargar, el mapa vuelve al último lugar visto por el usuario
const MapPositionSaver = () => {
    const map = useMap();
    useEffect(() => {
        const savePosition = () => {
            const center = map.getCenter();
            sessionStorage.setItem('map_lat', center.lat);
            sessionStorage.setItem('map_lng', center.lng);
            sessionStorage.setItem('map_zoom', map.getZoom());
        };
        map.on('moveend', savePosition);
        map.on('zoomend', savePosition);
        return () => {
            map.off('moveend', savePosition);
            map.off('zoomend', savePosition);
        };
    }, [map]);
    return null;
};

const MapComponent = ({ sedes, onAnalysisUpdate, children, focusLocation, bufferRadiusKm = 2, externalZoneTrigger = null }) => {
    const [drawnZones, setDrawnZones] = useState([]);
    const [dismissedTriggerTs, setDismissedTriggerTs] = useState(null);
    const [selectedDistanceLine, setSelectedDistanceLine] = useState(null);
    const [distanceCardCollapsed, setDistanceCardCollapsed] = useState(false);

    const externalZones = useMemo(() => {
        if (!externalZoneTrigger || externalZoneTrigger.type === 'clear') return [];
        if (dismissedTriggerTs && externalZoneTrigger.timestamp === dismissedTriggerTs) return [];
        return Array.isArray(externalZoneTrigger.zones) ? externalZoneTrigger.zones : [];
    }, [externalZoneTrigger, dismissedTriggerTs]);

    const programmaticPolygons = useMemo(() => {
        return externalZones
            .filter(z => z?.geometry?.type === 'Polygon')
            .map(z => ({
                coords: z.geometry.coordinates[0].map(c => [c[1], c[0]]),
                color: z.properties?.color || '#dc2626'
            }));
    }, [externalZones]);

    const allActiveZones = useMemo(
        () => [...drawnZones, ...externalZones],
        [drawnZones, externalZones]
    );

    // Recibe la lista exacta de zonas actualmente vivas en Leaflet Draw
    const handleDrawnZonesChange = (activeDrawnGeoJsons) => {
        setDrawnZones(activeDrawnGeoJsons);
        // Si el usuario borró todas las figuras del mapa, también limpiamos cualquier polígono externo (ej. sismo)
        if (activeDrawnGeoJsons.length === 0 && externalZones.length > 0 && externalZoneTrigger?.timestamp) {
            setDismissedTriggerTs(externalZoneTrigger.timestamp);
            setSelectedDistanceLine(null);
        }
    };

    const impactResult = useMemo(() => {
        const currentSedes = sedes || [];
        if (!allActiveZones.length || !currentSedes.length) {
            return {
                analyzedSedes: currentSedes.map(s => ({ ...s, status: 'normal' })),
                affected: [],
                nearby: [],
            };
        }

        const affected = [];
        const nearby = [];

        const updatedSedes = currentSedes.map(sede => {
            const point = turf.point([sede.longitud, sede.latitud]);
            let status = 'normal';

            const isInside = allActiveZones.some(zone => {
                if (zone.geometry?.type !== 'Polygon') return false;
                return turf.booleanPointInPolygon(point, zone);
            });

            if (isInside) {
                status = 'affected';
                affected.push(sede);
            } else {
                const isNearby = allActiveZones.some(zone => {
                    if (zone.geometry?.type !== 'Polygon') return false;
                    const buffered = turf.buffer(zone, bufferRadiusKm, { units: 'kilometers' });
                    return turf.booleanPointInPolygon(point, buffered);
                });

                if (isNearby) {
                    status = 'nearby';
                    nearby.push(sede);
                }
            }
            return { ...sede, status };
        });

        return { analyzedSedes: updatedSedes, affected, nearby };
    }, [allActiveZones, sedes, bufferRadiusKm]);

    const analyzedSedes = impactResult.analyzedSedes;

    useEffect(() => {
        if (onAnalysisUpdate) {
            onAnalysisUpdate(impactResult.affected, impactResult.nearby, allActiveZones);
        }
    }, [impactResult, allActiveZones, onAnalysisUpdate]);

    // Calcular distancias desde la zona marcada hacia las sedes más próximas para mostrarlas en la tarjeta flotante limpia
    const distanceSummaryList = useMemo(() => {
        if (!allActiveZones.length || !analyzedSedes.length) return [];

        const bestBySede = new Map();

        allActiveZones.forEach((zone) => {
            if (!zone || zone.geometry?.type !== 'Polygon') return;
            const centerPt = turf.centroid(zone);
            const [cLon, cLat] = centerPt.geometry.coordinates;

            analyzedSedes.forEach((s) => {
                const dKm = turf.distance(centerPt, turf.point([s.longitud, s.latitud]), { units: 'kilometers' });
                const prev = bestBySede.get(s.id);
                if (!prev || dKm < prev.dKm) {
                    bestBySede.set(s.id, {
                        ...s,
                        dKm,
                        distLabel: dKm < 1 ? `${Math.round(dKm * 1000)} m` : `${dKm.toFixed(2)} km`,
                        fromCoords: [cLat, cLon],
                        toCoords: [s.latitud, s.longitud],
                        color: s.status === 'affected' ? '#dc2626' : (s.status === 'nearby' ? '#ea580c' : '#2563eb')
                    });
                }
            });
        });

        const allRanked = Array.from(bestBySede.values()).sort((a, b) => a.dKm - b.dKm);
        const impacted = allRanked.filter(s => s.status === 'affected' || s.status === 'nearby');
        if (impacted.length > 0) {
            return impacted.slice(0, 6);
        }
        return allRanked.filter(s => s.dKm <= 30).slice(0, 3);
    }, [allActiveZones, analyzedSedes]);

    const activeDistanceLine = allActiveZones.length > 0 ? selectedDistanceLine : null;

    // Restaurar la última posición guardada en sessionStorage (o inicio por defecto: Bogotá)
    const savedLat = parseFloat(sessionStorage.getItem('map_lat')) || 4.6097;
    const savedLng = parseFloat(sessionStorage.getItem('map_lng')) || -74.0817;
    const savedZoom = parseInt(sessionStorage.getItem('map_zoom')) || 6;

    return (
        <div className="card" style={{ height: '100%', width: '100%', padding: 0, overflow: 'hidden', borderRadius: '0' }}>
            <MapContainer center={[savedLat, savedLng]} zoom={savedZoom} style={{ height: '100%', width: '100%' }} zoomControl={false}>
                <ZoomControl position="topright" />
                <MapController focusLocation={focusLocation} />
                <MapPositionSaver />  {/* Guarda posicion automaticamente */}
                <SearchControl />
                <TileLayer
                    attribution='Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, USGS, Intermap, iPC, NRCAN, Esri Japan, METI, Esri China (Hong Kong), Esri (Thailand), TomTom, 2012'
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
                    crossOrigin="anonymous"
                />
                {children}
                <MapDrawControl onZonesChange={handleDrawnZonesChange} />

                {programmaticPolygons.map((poly, idx) => (
                    <Polygon
                        key={`prog-poly-${idx}`}
                        positions={poly.coords}
                        pathOptions={{ color: poly.color, fillColor: poly.color, fillOpacity: 0.2, weight: 2 }}
                    />
                ))}

                {/* Solo se dibuja la línea punteada hacia una sede si el usuario hace clic sobre ella en la tarjeta flotante */}
                {activeDistanceLine && (
                    <Polyline
                        positions={[activeDistanceLine.fromCoords, activeDistanceLine.toCoords]}
                        pathOptions={{
                            color: activeDistanceLine.color,
                            weight: 2.5,
                            dashArray: '6, 6',
                            opacity: 0.9
                        }}
                    >
                        <Tooltip permanent direction="center" className="distance-line-tooltip">
                            📏 {activeDistanceLine.distLabel} a {activeDistanceLine.nombre.replace('Colmédica ', '')}
                        </Tooltip>
                    </Polyline>
                )}

                {(analyzedSedes.length > 0 ? analyzedSedes : sedes).map((sede) => (
                    <Marker
                        key={sede.id}
                        position={[sede.latitud, sede.longitud]}
                        zIndexOffset={1000}
                        icon={sede.status === 'affected' ? dangerIcon : (sede.status === 'nearby' ? warningIcon : normalIcon)}
                    >
                        <Popup>
                            <div style={{ minWidth: '220px' }}>
                                <h3 style={{ margin: '0 0 5px 0', color: '#0f172a', fontSize: '0.95rem' }}>{sede.nombre}</h3>
                                <p style={{ margin: '0', fontSize: '0.85em', color: '#64748b' }}>{sede.direccion}</p>
                                <span style={{
                                    display: 'inline-block',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    fontSize: '0.78rem',
                                    marginTop: '6px',
                                    color: 'white',
                                    background: sede.status === 'affected' ? '#ef4444' : (sede.status === 'nearby' ? '#f59e0b' : '#3b82f6')
                                }}>
                                    {sede.status === 'affected' ? '⚠️ Afectada' : (sede.status === 'nearby' ? `⚠️ Cercana (< ${bufferRadiusKm < 1 ? `${bufferRadiusKm * 1000}m` : `${bufferRadiusKm}km`})` : '✅ Operativa')}
                                </span>
                                {Array.isArray(sede.procesos) && sede.procesos.length > 0 && (() => {
                                    const crit = sede.procesos.filter(p => normalizeCriticidad(p.criticidad) === 'Crítico').length;
                                    const es = sede.procesos.filter(p => normalizeCriticidad(p.criticidad) === 'Esencial').length;
                                    const imp = sede.procesos.filter(p => normalizeCriticidad(p.criticidad) === 'Importante').length;
                                    const apo = sede.procesos.filter(p => normalizeCriticidad(p.criticidad) === 'De Apoyo').length;
                                    const critRto = getMinRtoLabel(sede.procesos);
                                    return (
                                        <div style={{ marginTop: '8px', paddingTop: '7px', borderTop: '1px solid #e2e8f0', fontSize: '0.76rem', color: '#334155' }}>
                                            <div style={{ fontWeight: 700, marginBottom: '4px', color: '#0f172a' }}>
                                                ⚙️ Procesos: {sede.procesos.length}
                                                {critRto !== 'N/A' && <span style={{ fontWeight: 600, color: '#dc2626', marginLeft: '6px' }}>• RTO Crítico: {critRto}</span>}
                                            </div>
                                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                                <span style={{ background: '#fee2e2', color: '#991b1b', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, fontSize: '0.7rem' }}>Crítico: {crit}</span>
                                                {es > 0 && <span style={{ background: '#ffedd5', color: '#9a3412', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, fontSize: '0.7rem' }}>Esencial: {es}</span>}
                                                {imp > 0 && <span style={{ background: '#fef9c3', color: '#854d0e', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, fontSize: '0.7rem' }}>Importante: {imp}</span>}
                                                {apo > 0 && <span style={{ background: '#dcfce7', color: '#166534', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, fontSize: '0.7rem' }}>De Apoyo: {apo}</span>}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>

            {/* Tarjeta Flotante Compacta de Distancias (No invade el polígono en el mapa y se oculta en la foto del PDF) */}
            {distanceSummaryList.length > 0 && (
                <div
                    className="pdf-ignore-control"
                    style={{
                        position: 'absolute',
                        bottom: '16px',
                        left: '16px',
                    zIndex: 1000,
                    background: 'rgba(15, 23, 42, 0.92)',
                    backdropFilter: 'blur(8px)',
                    color: 'white',
                    borderRadius: '12px',
                    border: '1px solid rgba(255,255,255,0.15)',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                    width: distanceCardCollapsed ? 'auto' : '270px',
                    overflow: 'hidden',
                    fontSize: '0.78rem'
                }}>
                    <div
                        onClick={() => setDistanceCardCollapsed(!distanceCardCollapsed)}
                        style={{
                            padding: '8px 12px',
                            background: 'rgba(255,255,255,0.06)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            cursor: 'pointer',
                            fontWeight: 700,
                            gap: '10px'
                        }}
                        title="Clic para minimizar o expandir"
                    >
                        <span>📏 Distancia a Sedes ({distanceSummaryList.length})</span>
                        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{distanceCardCollapsed ? '▲' : '▼'}</span>
                    </div>

                    {!distanceCardCollapsed && (
                        <div style={{ padding: '8px 10px', maxHeight: '175px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginBottom: '2px' }}>
                                Toque una sede para trazar/ocultar su línea en el mapa:
                            </div>
                            {distanceSummaryList.map((item) => {
                                const isSelected = activeDistanceLine?.id === item.id;
                                const badgeColor = item.status === 'affected' ? '#ef4444' : (item.status === 'nearby' ? '#f59e0b' : '#3b82f6');
                                return (
                                    <div
                                        key={item.id}
                                        onClick={() => setSelectedDistanceLine(isSelected ? null : item)}
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '5px 8px',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            background: isSelected ? 'rgba(59, 130, 246, 0.28)' : 'rgba(255,255,255,0.04)',
                                            border: isSelected ? '1px solid #60a5fa' : '1px solid transparent',
                                            transition: 'all 0.15s'
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: badgeColor, flexShrink: 0 }} />
                                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 600 }}>
                                                {item.nombre.replace('Colmédica ', '')}
                                            </span>
                                        </div>
                                        <span style={{ fontWeight: 800, color: '#e2e8f0', marginLeft: '8px', flexShrink: 0 }}>
                                            {item.distLabel}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default MapComponent;
