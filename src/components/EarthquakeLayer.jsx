import { useState, useEffect, useRef } from 'react';
import { CircleMarker, Popup } from 'react-leaflet';
import { calcDistanceKm } from '../utils/geoUtils';
import { isSafeHttpUrl } from '../utils/securityUtils';

/**
 * EarthquakeLayer — Capa de sismos en Colombia (Doble fuente oficial con CORS *: USGS + EMSC).
 *
 * - Consulta en paralelo:
 *   1) USGS Earthquake API (sismos globales M >= 4.5, gran precisión)
 *   2) EMSC SeismicPortal (sismos regionales M >= 2.5 en Colombia y fronteras Panamá/Ecuador/Venezuela)
 * - Deduplica automáticamente eventos reportados por ambas agencias (< 3 min y < 65 km).
 * - El MONITOREO siempre está activo en segundo plano; el dibujo en mapa ocurre cuando visible=true.
 */

const COLOMBIA_BOUNDS = {
    minLat: -4.5,
    maxLat: 13.5,
    minLon: -80.0,
    maxLon: -66.5,
};

const fetchWithTimeout = async (url, timeoutMs = 10000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
};

const normalizePlaceName = (rawPlace) => {
    if (!rawPlace) return 'Colombia';
    return String(rawPlace)
        .replace(/PANAMA-COLOMBIA BORDER REGION/i, 'Frontera Panamá - Colombia')
        .replace(/COLOMBIA-ECUADOR BORDER REGION/i, 'Frontera Colombia - Ecuador')
        .replace(/COLOMBIA-VENEZUELA BORDER REGION/i, 'Frontera Colombia - Venezuela')
        .replace(/NEAR COAST OF ECUADOR/i, 'Cerca a costa de Ecuador / Nariño')
        .replace(/NORTHERN COLOMBIA/i, 'Norte de Colombia')
        .replace(/CENTRAL COLOMBIA/i, 'Centro de Colombia')
        .replace(/WESTERN COLOMBIA/i, 'Occidente de Colombia');
};

const EarthquakeLayer = ({ visible, onAlertsUpdate, onRealEarthquakeAlert, sedes = [], refreshSignal = 0 }) => {
    const [earthquakes, setEarthquakes] = useState([]);
    const onAlertsUpdateRef = useRef(onAlertsUpdate);
    const onRealEarthquakeAlertRef = useRef(onRealEarthquakeAlert);

    useEffect(() => {
        onAlertsUpdateRef.current = onAlertsUpdate;
        onRealEarthquakeAlertRef.current = onRealEarthquakeAlert;
    }, [onAlertsUpdate, onRealEarthquakeAlert]);

    // Monitoreo SIEMPRE activo (independiente de visible)
    useEffect(() => {
        let cancelled = false;

        const fetchEarthquakes = async () => {
            try {
                const startTime = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
                const usgsUrl =
                    `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${startTime}` +
                    `&minlatitude=${COLOMBIA_BOUNDS.minLat}&maxlatitude=${COLOMBIA_BOUNDS.maxLat}` +
                    `&minlongitude=${COLOMBIA_BOUNDS.minLon}&maxlongitude=${COLOMBIA_BOUNDS.maxLon}` +
                    `&orderby=time&limit=50`;
                const emscUrl =
                    `https://www.seismicportal.eu/fdsnws/event/1/query?format=json&start=${startTime}` +
                    `&minlat=${COLOMBIA_BOUNDS.minLat}&maxlat=${COLOMBIA_BOUNDS.maxLat}` +
                    `&minlon=${COLOMBIA_BOUNDS.minLon}&maxlon=${COLOMBIA_BOUNDS.maxLon}` +
                    `&limit=50`;

                const [usgsRes, emscRes] = await Promise.allSettled([
                    fetchWithTimeout(usgsUrl, 10000),
                    fetchWithTimeout(emscUrl, 10000),
                ]);

                if (cancelled) return;

                const rawEvents = [];

                // 1. Parsear USGS
                if (usgsRes.status === 'fulfilled' && Array.isArray(usgsRes.value?.features)) {
                    usgsRes.value.features.forEach((q) => {
                        const [lon, lat, depth] = q.geometry?.coordinates || [];
                        if (typeof lat !== 'number' || typeof lon !== 'number') return;
                        const timeMs = q.properties?.time || 0;
                        const rawUrl = q.properties?.url || `https://earthquake.usgs.gov/earthquakes/eventpage/${encodeURIComponent(q.id)}`;
                        rawEvents.push({
                            id: `usgs-${q.id}`,
                            lat,
                            lon,
                            depth: Math.abs(Math.round((depth ?? 0) * 10) / 10),
                            mag: Number(q.properties?.mag ?? 0),
                            magType: q.properties?.magType || 'Mw',
                            place: normalizePlaceName(q.properties?.place || 'Colombia'),
                            timeMs,
                            status: q.properties?.status || 'reviewed',
                            source: 'USGS',
                            url: isSafeHttpUrl(rawUrl) ? rawUrl : 'https://earthquake.usgs.gov/earthquakes/map/',
                        });
                    });
                }

                // 2. Parsear EMSC (incluye sismos regionales M 2.5+ en Colombia y fronteras)
                if (emscRes.status === 'fulfilled' && Array.isArray(emscRes.value?.features)) {
                    emscRes.value.features.forEach((q) => {
                        const [lon, lat, depth] = q.geometry?.coordinates || [];
                        if (typeof lat !== 'number' || typeof lon !== 'number') return;
                        const timeMs = q.properties?.time ? Date.parse(q.properties.time) : 0;
                        const unid = q.properties?.unid || q.id;
                        const rawUrl = `https://www.emsc-csem.org/Earthquake_information/earthquake.php?id=${encodeURIComponent(q.properties?.source_id || unid)}`;
                        rawEvents.push({
                            id: `emsc-${unid}`,
                            lat,
                            lon,
                            depth: Math.abs(Math.round((depth ?? 0) * 10) / 10),
                            mag: Number(q.properties?.mag ?? 0),
                            magType: q.properties?.magtype || 'ML',
                            place: normalizePlaceName(q.properties?.flynn_region || 'Colombia'),
                            timeMs: Number.isNaN(timeMs) ? 0 : timeMs,
                            status: 'reviewed',
                            source: 'EMSC',
                            url: isSafeHttpUrl(rawUrl) ? rawUrl : 'https://www.emsc-csem.org/',
                        });
                    });
                }

                // 3. Deduplicar eventos detectados por ambas agencias (diferencia < 3 min y < 65 km)
                const merged = [];
                rawEvents
                    .sort((a, b) => b.timeMs - a.timeMs)
                    .forEach((ev) => {
                        const existing = merged.find(
                            (m) =>
                                Math.abs(m.timeMs - ev.timeMs) <= 3 * 60 * 1000 &&
                                calcDistanceKm(m.lat, m.lon, ev.lat, ev.lon) <= 65
                        );
                        if (existing) {
                            // Conservar la mayor magnitud y combinar referencia geográfica si aporta contexto fronterizo
                            if (ev.mag > existing.mag) existing.mag = ev.mag;
                            if (!existing.source.includes(ev.source)) {
                                existing.source = `${existing.source} / ${ev.source}`;
                            }
                            if (ev.place.includes('Frontera') && !existing.place.includes('Frontera')) {
                                existing.place = `${ev.place} (${existing.place})`;
                            }
                        } else {
                            merged.push({ ...ev });
                        }
                    });

                const nowMs = Date.now();
                const last24hMs = nowMs - 24 * 60 * 60 * 1000;

                const colQuakes = merged.map((q) => {
                    const localTimeStr = q.timeMs ? new Date(q.timeMs).toLocaleString('es-CO') : 'Reciente';
                    let closestSede = null;
                    let minDistKm = Infinity;

                    if (Array.isArray(sedes) && sedes.length > 0) {
                        sedes.forEach((s) => {
                            const d = calcDistanceKm(q.lat, q.lon, parseFloat(s.latitud), parseFloat(s.longitud));
                            if (d < minDistKm) {
                                minDistKm = d;
                                closestSede = s;
                            }
                        });
                    }

                    return {
                        ...q,
                        localTime: localTimeStr,
                        isLast24h: q.timeMs >= last24hMs,
                        closestSedeName: closestSede ? closestSede.nombre : null,
                        closestSedeCity: closestSede ? closestSede.ciudad : null,
                        closestSedeDistKm: closestSede ? Math.round(minDistKm) : null,
                        isNearColmedicaCity: minDistKm <= 120,
                    };
                });

                setEarthquakes(colQuakes);

                if (onAlertsUpdateRef.current) {
                    const alerts = colQuakes.map((q) => ({
                        id: q.id,
                        mag: q.mag,
                        place: q.place,
                        time: q.localTime,
                        timeMs: q.timeMs,
                        isLast24h: q.isLast24h,
                        depth: q.depth,
                        source: q.source,
                        closestSedeName: q.closestSedeName,
                        closestSedeCity: q.closestSedeCity,
                        closestSedeDistKm: q.closestSedeDistKm,
                        isNearColmedicaCity: q.isNearColmedicaCity,
                        coordinates: [q.lat, q.lon, q.depth],
                    }));
                    onAlertsUpdateRef.current(alerts);
                }

                // Alerta Automática en Tiempo Real: solo para sismos recientes (últimas 12 horas y magnitud >= 4.0)
                // Los sismos anteriores (24h / 7 días) siguen visibles en la capa de Sismos sin lanzar popup emergente.
                if (onRealEarthquakeAlertRef.current && colQuakes.length > 0) {
                    const seenIdsRaw = sessionStorage.getItem('sgcn_seen_quakes');
                    const seenIds = seenIdsRaw ? JSON.parse(seenIdsRaw) : [];
                    const last12hMs = nowMs - 12 * 60 * 60 * 1000;

                    const candidateQuake = colQuakes.find(
                        (q) => q.timeMs >= last12hMs && q.mag >= 4.0 && !seenIds.includes(q.id)
                    );

                    if (candidateQuake) {
                        onRealEarthquakeAlertRef.current({
                            id: candidateQuake.id,
                            mag: candidateQuake.mag,
                            place: candidateQuake.place,
                            localTime: candidateQuake.localTime,
                            depth: candidateQuake.depth,
                            source: candidateQuake.source,
                            closestSedeName: candidateQuake.closestSedeName,
                            closestSedeCity: candidateQuake.closestSedeCity,
                            closestSedeDistKm: candidateQuake.closestSedeDistKm,
                            isNearColmedicaCity: candidateQuake.isNearColmedicaCity,
                            isLast24h: candidateQuake.isLast24h,
                            coordinates: [candidateQuake.lon, candidateQuake.lat],
                        });
                    }
                }
            } catch (error) {
                console.error('Error fetching seismic data:', error);
            }
        };

        fetchEarthquakes();
        const interval = setInterval(fetchEarthquakes, 5 * 60 * 1000);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [sedes, refreshSignal]);

    if (!visible) return null;

    const getColor = (mag) => {
        if (mag >= 5.0) return '#dc2626';
        if (mag >= 4.0) return '#ea580c';
        return '#ca8a04';
    };

    const getRadius = (mag) => Math.max(mag * 4, 6);

    return (
        <>
            {earthquakes.map((quake) => (
                <CircleMarker
                    key={quake.id}
                    center={[quake.lat, quake.lon]}
                    pathOptions={{
                        color: getColor(quake.mag),
                        fillColor: getColor(quake.mag),
                        fillOpacity: 0.65,
                        weight: 1.5,
                    }}
                    radius={getRadius(quake.mag)}
                >
                    <Popup>
                        <div className="p-2 min-w-[220px]">
                            <h3 className="font-bold text-slate-800 text-lg border-b pb-1 mb-2">
                                ⚡ Sismo Detectado
                            </h3>
                            <div className="space-y-1 text-sm text-slate-600">
                                <p><strong className="text-slate-900">Magnitud:</strong> {quake.mag} {quake.magType}</p>
                                <p><strong className="text-slate-900">Ubicación:</strong> {quake.place}</p>
                                <p><strong className="text-slate-900">Fecha/Hora:</strong> {quake.localTime}</p>
                                <p><strong className="text-slate-900">Profundidad:</strong> {quake.depth} km</p>
                                {quake.closestSedeName && (
                                    <p className="mt-1 p-1.5 bg-red-50 border border-red-200 rounded text-red-800 text-xs font-semibold">
                                        🏢 Sede Colmédica más cercana:<br />
                                        {quake.closestSedeName} ({quake.closestSedeDistKm} km)
                                    </p>
                                )}
                                <a
                                    href={quake.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block mt-3 text-blue-600 hover:underline font-medium"
                                >
                                    Ver detalle oficial ↗
                                </a>
                            </div>
                        </div>
                    </Popup>
                </CircleMarker>
            ))}
        </>
    );
};

export default EarthquakeLayer;
