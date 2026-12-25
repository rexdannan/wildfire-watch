// Beta-only emergency simulator. wildfire-watch.html loads this only under /beta/.
// It fakes what the data sources return, so the app's real screens and logic run.
// Nothing here is saved: reloading the page turns every simulation off.
(function(){
  if(!IS_BETA) return;

  const SCENARIOS = [
    ['redFlag',  'Red Flag Warning'],
    ['fireWarn', 'Fire Warning with evacuation wording'],
    ['wind',     'Wind shift: 30 mph toward you, hot and dry'],
    ['stale',    'Lost connection (data 45 minutes old)'],
    ['dead',     'No connection and nothing saved']
  ];
  const on = {};
  let started = Date.now(); // makes each new simulated alert count as new

  const realFetchLive = fetchLive;

  function fakeAlert(key, event, headline, severity){
    const end = new Date(Date.now() + 6*3600*1000).toISOString();
    return { id:`sim-${key}-${started}`, properties:{
      event:`${event} (SIMULATED)`, headline:`SIMULATED, not real: ${headline}`,
      severity, expires:end, ends:end } };
  }

  // Wind comes from the entered fire's direction if there is one, otherwise the west
  function windFrom(){
    const lat = parseFloat(document.getElementById('fireLat').value);
    const lon = parseFloat(document.getElementById('fireLon').value);
    if(isNaN(lat) || isNaN(lon)) return 'W';
    const bearing = calculateBearingDistance(state.lat, state.lon, lat, lon).bearing;
    return ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(bearing/22.5) % 16];
  }

  fetchLive = async function(url){
    if(on.dead) throw new Error('simulated: no connection');
    const res = await realFetchLive(url);
    if(url.includes('/alerts/active')){
      const extra = [];
      if(on.redFlag) extra.push(fakeAlert('redflag','Red Flag Warning','critical fire weather for your area','Severe'));
      if(on.fireWarn) extra.push(fakeAlert('fire','Fire Warning','evacuation ordered near your area, leave the area now','Extreme'));
      res.data.features = [...extra, ...(res.data.features || [])];
    }
    if(on.wind && res.data.properties && res.data.properties.periods){
      res.data.properties.periods.forEach(p=>{
        p.windSpeed = '30 mph';
        p.windDirection = windFrom();
        p.temperature = 92;
        p.relativeHumidity = { value: 8 };
      });
    }
    if(on.stale) res.cachedAt = new Date(Date.now() - 45*60*1000);
    return res;
  };

  const panel = document.createElement('details');
  panel.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:9500;max-width:300px;background:#2a2140;color:#fff;border:2px solid #7c5cd6;border-radius:10px;font:14px sans-serif;';
  panel.innerHTML = '<summary style="padding:10px 14px;cursor:pointer;font-weight:700;">Simulator</summary>'
    + SCENARIOS.map(([key,label])=>`<label style="display:flex;gap:10px;align-items:center;padding:8px 14px;"><input type="checkbox" data-sim="${key}"> ${label}</label>`).join('');
  document.body.appendChild(panel);

  const warning = document.createElement('div');
  warning.textContent = 'SIMULATION ACTIVE: none of these conditions are real';
  warning.style.cssText = 'display:none;position:fixed;left:0;right:0;top:0;z-index:9600;background:#d0342c;color:#fff;text-align:center;font:700 14px sans-serif;padding:8px;pointer-events:none;';
  document.body.appendChild(warning);

  panel.addEventListener('change', async e=>{
    const key = e.target.dataset.sim;
    if(!key) return;
    on[key] = e.target.checked;
    started = Date.now();
    warning.style.display = Object.values(on).some(Boolean) ? 'block' : 'none';
    reloadAirNowWidget();
    loadAlerts();
    await loadWeather();
    // Refresh an already-shown threat result with the new wind
    const lat = parseFloat(document.getElementById('fireLat').value);
    const lon = parseFloat(document.getElementById('fireLon').value);
    if(document.getElementById('windThreatResult').textContent && !isNaN(lat) && !isNaN(lon)){
      calculateThreatFromCoordinates(lat, lon, null);
    }
  });
})();
