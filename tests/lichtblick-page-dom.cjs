const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const now=Math.floor(Date.now()/1000);
const state={updatedAt:now,enabled:true,recommendation:{source:1,valid:true,powerPercent:35,validUntil:now+600,reason:'Heat pump preferred'},
 values:{PriceValid:true,PriceAvailable:true,CurrentPriceCt:19.25,PriceStart:now-300,PriceEnd:now+600,PriceStatus:'OK',ReferenceThresholdCt:30,ThresholdCt:37.09,
 EffectiveThresholdCt:27.82,EntryThresholdCt:25.82,WeatherModelValid:true,WeatherHeatPumpPowerPercent:35,WeatherOutsideTemperatureC:7,
 WeatherCOP:5.78,WeatherSystemCOP:3.6125,WeatherHeatPumpKW:1,WeatherModelStatus:'Provisional curve',DailyCandidateCt:0,ThresholdCalculatedAt:0,LastSuccessfulFetch:now-100,DailyStatus:'Learning disabled',FetchStatus:'88 prices'},
 settings:{weatherEnabled:true,safetyMarginPercent:25,hysteresisCt:2,referenceTemperatureC:2,gasPriceCt:10.48,referenceGasPriceCt:10.48,fanKW:0.6,postalCode:'14167'},
 outside:{temperatureC:7,updatedAt:now-60},curve:[{outsideC:7,powerPercent:35,cop:5.78,heatPumpKW:1}],
 slots:[{start:now-300,end:now+600,price:19.25},{start:now+600,end:now+1500,price:25.84}],debug:'No errors'};
const chart={from:now-86400,to:now+86400,resolution:'15-minute intervals',storedIntervals:2,expectedIntervals:192,retailIntervals:2,confirmedIntervals:1,missingIntervals:190,points:[{start:now-900,end:now,price:-2.5,marketCt:-5,source:'lichtblick-quote',verified:true},{start:now+900,end:now+1800,price:29.75,marketCt:10,source:'smard-reconstructed',verified:false}]};
const fixedComparison={schema:1,from:now-86400,to:now,fromDate:'2026-10-24',throughDate:'2026-10-24',summary:{matchedSeconds:86400,matchedKWh:10,knownMeterKWh:10,dynamicCostEuro:2.17,weightedPriceCt:21.7,timeCoveragePercent:100,consumptionCoveragePercent:100,carriedPriceSeconds:0,missingMeterIntervals:0,missingPriceIntervals:0,unconfirmedPriceKWh:0,appEstimateKWh:0,complete:true,provisional:false},days:[],missingArchiveIntervals:0,warnings:['Supplier note <img src=x>'],errors:[]};
fixedComparison.days=[{...fixedComparison.summary,date:'2026-10-24',start:now-86400,end:now,comparisonDynamicCostEuro:2.17}];
const consumption={from:now-86400,to:now,resolution:'daily',preparedThrough:'2026-10-12T00:00:00+02:00',points:[{start:now-86400,end:now,cleanedKWh:10,referenceKWh:11,tariffCostEuro:3.3,qualityFlags:129}],references:[{invoice_number:'fixture',from:'2026-10-01',to_inclusive:'2026-10-10',billed_kwh:110,billed_gross_eur:40,dated_tariff_cost_on_reference_curve_eur:39,billing_reconciliation_eur:1,wholeReferenceSelected:false}],totals:{knownCleanedKWh:10,knownReferenceKWh:11,knownTariffCostEuro:3.3,fullPeriodReconciliationEuro:0,knownCostWithFullPeriodReconciliationEuro:3.3,missingEnergyIntervals:0,missingPriceIntervals:0,explicitResetEstimateKWh:.1,withoutConsumptionReferenceIntervals:0,unconfirmedPriceIntervals:0,coveredSeconds:86400,requestedSeconds:86400}};
const gas={from:now-86400,to:now,resolution:'daily',preparedThrough:'2026-10-12T17:50:15+02:00',points:[{start:now-86400,end:now,observedM3:4,knownObservedM3:4,qualityFlags:32}],invoices:[{from:'2026-10-01',to:'2026-10-10',supplier_m3:12,cleaned_observed_m3:10,supplier_minus_cleaned_m3:2,supplier_kwh:133,supply_gross_eur:25,december_aid_gross_eur:0,price_brake_credit_eur:2,cost_after_aid_eur:23,wholeInvoiceSelected:false}],totals:{knownObservedM3:4,missingObservationDays:0,resetIntervalDays:0,laterUnreviewedDays:0,completeInvoices:0,invoicedM3:0,invoicedKWh:0,supplyGrossEuro:0,creditsEuro:0,costAfterAidEuro:0}};
const water={from:now-86400,to:now,resolution:'daily',houseIncludesGarden:true,tariffs:[],streams:{},points:[{start:now-86400,end:now,streams:{}}]};
for(const key of ['house','garden','well']){const value=key==='house'?2:key==='garden'?1:3,cost=key==='well'?0:key==='house'?8:2;water.streams[key]={totals:{knownM3:value,knownCostEuro:cost,knownVariableCostEuro:cost,knownFixedCostEuro:0,missingVolumeDays:0,incompleteCostDays:0,completeVolume:true,completeCost:true},error:''};water.points[0].streams[key]={knownM3:value,knownCostEuro:cost,missingVolumeDays:0,incompleteCostDays:0,qualityFlags:0};}
water.electronic=JSON.parse(JSON.stringify(water));water.waterDisplayMode=water.electronic.waterDisplayMode='main-includes-garden';Object.assign(water.electronic.streams.house.totals,{knownM3:3,knownMainMeterM3:3,knownCostEuro:11,knownVariableCostEuro:11});Object.assign(water.electronic.streams.garden,{referenceOnlyVolume:true});Object.assign(water.electronic.streams.garden.totals,{knownCostEuro:-1,knownVariableCostEuro:-1});Object.assign(water.electronic.points[0].streams.house,{knownM3:3,knownCostEuro:11});Object.assign(water.electronic.points[0].streams.garden,{knownM3:null,knownCostEuro:-1});
water.electronic.from=now-2*86400;water.electronic.points=[{start:now-2*86400,end:now-86400,streams:{house:{knownM3:1,knownCostEuro:4,missingVolumeDays:0,incompleteCostDays:0},garden:{knownM3:null,knownCostEuro:-1,missingVolumeDays:0,incompleteCostDays:0},well:{knownM3:1,knownCostEuro:0,missingVolumeDays:0,incompleteCostDays:0}}},{start:now-86400,end:now,streams:{house:{knownM3:2,knownCostEuro:7,missingVolumeDays:0,incompleteCostDays:0},garden:{knownM3:null,knownCostEuro:0,missingVolumeDays:0,incompleteCostDays:0},well:{knownM3:2,knownCostEuro:0,missingVolumeDays:0,incompleteCostDays:0}}}];
const total={from:now-86400,to:now,resolution:'daily',streams:{},points:[{start:now-86400,end:now,streams:{}}],totals:{knownCostEuro:12,knownEnergyKWh:20,knownWaterM3:6,completeCost:false}};
for(const key of ['electricity','gas','house','garden','well']){const volume=key==='electricity'?10:key==='gas'?10:key==='house'?2:key==='garden'?1:3,cost=key==='electricity'?-2:key==='gas'?4:key==='house'?8:key==='garden'?2:0;total.streams[key]={knownVolume:volume,knownCostEuro:cost,unit:key==='electricity'||key==='gas'?'kWh':'m³',incompleteVolumeDays:0,incompleteCostDays:key==='gas'?1:0,error:''};total.points[0].streams[key]={knownVolume:volume,knownCostEuro:cost,incompleteVolumeDays:0,incompleteCostDays:key==='gas'?1:0};}
state.heating={connected:true,instanceID:11543,path:'/hook/heating_11543',automatic:true,points:[{outside:12,incoming:23,powerPercent:50,systemInputKW:3.06,estimatedSystemCOP:3.61,usable:true}],reason:'Measured comparison',economics:{valid:true,source:1,powerPercent:50,validUntil:now+600,breakEvenEuro:.3786,entryEuro:.2639,exitEuro:.2839,breakEvenCt:37.86,entryCt:26.39,exitCt:28.39,gasEfficiencyPercent:100,outside:12,incoming:23,target:23,targetMinusIncoming:0,point:{estimatedSystemCOP:3.61,systemInputKW:3.06,airflowM3h:2000}}};
let code=200,fail=false,invalidUtilityBody=false,payload=state,calls=[],fixedPending=null;
let html=fs.readFileSync(__dirname+'/../LichtBlickElectricityPrice/page.html','utf8').replaceAll('{{NONCE}}','fixture').replaceAll('{{PATH}}','/hook/lichtblick_123').replaceAll('{{INSTANCE}}','123').replaceAll('{{PORTAL}}','/hook/portal').replaceAll('{{LOGIN}}','/hook/secrets_7?portal=1');
const dom=new JSDOM(html,{url:'https://prices.example/hook/lichtblick_123',runScripts:'dangerously',beforeParse(w){
 w.AbortController=AbortController;
total.waterDisplayMode='main-includes-garden';total.streams.house.knownVolume=3;total.streams.house.knownCostEuro=11;total.points[0].streams.house.knownVolume=3;total.points[0].streams.house.knownCostEuro=11;total.streams.garden.referenceOnlyVolume=true;total.streams.garden.knownCostEuro=-1;total.points[0].streams.garden.knownCostEuro=-1;
 w.fetch=async(url,options)=>{calls.push({url,options});if(fail)throw new Error('Offline');if(url.includes('view=electricity-price-comparison')&&fixedPending)return new Promise(resolve=>fixedPending.resolve=resolve);const data=url.includes('view=electricity-price-comparison')?fixedComparison:url.includes('view=price-history')?chart:url.includes('view=consumption-history')?consumption:url.includes('view=gas-history')?gas:url.includes('view=water-history')?water:url.includes('view=total-consumption')?total:payload;return {status:code,ok:code===200,json:async()=>data,text:async()=>invalidUtilityBody?'Fatal error: fixture memory failure':JSON.stringify(data)};};
}});
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
 await settle();const d=dom.window.document;
 const checkSeries=(chart,key,checked)=>{const input=d.querySelector('#'+chart.replace('-chart','-legend')+' input[data-series="'+key+'"]');assert.ok(input,'Dataset control exists: '+key);if(input.checked!==checked)input.click();};
 const hover=(id,t,model,left=75,right=975)=>{const root=d.querySelector('#'+id);root.getBoundingClientRect=()=>({left:100,top:50,width:1000,height:310,right:1100,bottom:360});root.dispatchEvent(new dom.window.MouseEvent('pointermove',{bubbles:true,clientX:100+left+(t-model.from)/(model.to-model.from)*(right-left),clientY:150}));const tip=d.querySelector('#chart-tooltip');assert.equal(tip.hidden,false,'Cursor tooltip is visible on '+id);return tip.textContent;};

 assert.equal(d.querySelector('#dashboard').hidden,false);
 assert.equal(calls.some(c=>c.url.includes('view=electricity-price-comparison')),false,'Heavy fixed-price comparison is calculated on request');
 d.querySelector('#fixed-show').click();await settle();
 assert.equal(d.querySelector('#fixed-average').textContent,'21.700');
 assert.equal(d.querySelector('#fixed-benchmark').textContent,'34.000');
 assert.equal(d.querySelector('#fixed-saving').textContent,'1.23 EUR');
 assert.ok(d.querySelector('#fixed-totals').textContent.includes('3.40 EUR'));
 assert.equal(d.querySelectorAll('#fixed-quality img').length,0,'Comparison diagnostics are text, not executable markup');
 assert.equal(d.querySelectorAll('#fixed-table tr').length,1);
 assert.match(hover('fixed-chart',now-3600,fixedComparison,70,970),/21[.,]700/,'Weighted-price chart has cursor values');
 const requests=calls.length;d.querySelector('#fixed-rate').value='40';d.querySelector('#fixed-rate').dispatchEvent(new dom.window.Event('change'));
 assert.equal(d.querySelector('#fixed-saving').textContent,'1.83 EUR');assert.equal(calls.length,requests,'Editing the benchmark reuses the same measured energy without another archive read');
 d.querySelector('#fixed-contract').click();assert.equal(d.querySelector('#fixed-rate').value,'35.479');assert.equal(d.querySelector('#fixed-saving').textContent,'1.38 EUR');
 d.querySelector('#fixed-rate').value='34';d.querySelector('#fixed-rate').dispatchEvent(new dom.window.Event('change'));
 d.querySelector('#fixed-range').value='custom';d.querySelector('#fixed-range').dispatchEvent(new dom.window.Event('change'));assert.equal(d.querySelector('#fixed-average').textContent,'—','Changing periods clears the old comparison');
 fixedPending={};d.querySelector('#fixed-show').click();await settle();d.querySelector('#fixed-from').value='2026-10-02';d.querySelector('#fixed-from').dispatchEvent(new dom.window.Event('change'));
 fixedPending.resolve({status:200,ok:true,json:async()=>fixedComparison});fixedPending=null;await settle();assert.equal(d.querySelector('#fixed-average').textContent,'—','Late comparison replies cannot restore a prior date selection');assert.equal(d.querySelector('#fixed-show').disabled,false);
 assert.equal(d.querySelector('#portal').getAttribute('href'),'/hook/portal');
 assert.equal(d.querySelector('#portal').hidden,false);
 assert.equal(d.querySelector('#portal').textContent, 'Home (Portal)');
 assert.equal(d.querySelector('#portal').getAttribute('target'), '_top');
 assert.equal(d.querySelector('main').firstElementChild, d.querySelector('#portal').closest('nav'), 'Home is the first control on the page');
 assert.equal(d.querySelector('#portal-unavailable').hidden, true);
 const withoutPortal = new JSDOM(html.replace('href="/hook/portal"','href=""'), {
  url:'https://prices.example/hook/lichtblick_123',
  runScripts:'dangerously',
  beforeParse(w) {
   w.AbortController = AbortController;
   w.fetch = async () => ({status:503, ok:false});
  }
 });
 try {
  await settle();
  const fallback = withoutPortal.window.document;
  assert.equal(fallback.getElementById('portal').hidden, true);
  assert.equal(fallback.getElementById('portal-unavailable').hidden, false);
  assert.equal(fallback.getElementById('portal-unavailable').disabled, true);
  assert.equal(fallback.getElementById('back').hidden, false, 'Browser Back stays available without a matching Portal');
 } finally {
  withoutPortal.window.close();
 }
 assert.equal(d.querySelector('#price').textContent,'19.25 ct/kWh');
 assert.equal(d.querySelector('#source').textContent,'Heat pump');
 assert.ok(d.querySelector('#power').textContent.includes('50%'));
 state.heating.economics.copMethod='surface';dom.window.render(state);
 assert.ok(d.querySelector('#power').textContent.includes('Modeled COP surface candidate'),'Provider page labels the modeled method');
 assert.ok(d.querySelector('#weather').textContent.includes('Calculated surface'),'Provider operating conditions show surface mode');
 assert.ok(d.querySelector('#weather').textContent.includes('Modeled electrical input'),'Inferred surface power is not labelled a meter measurement');
 state.heating.economics.copMethod='measured';state.heating.economics.point.electricalMethod='dedicated-heatpump-import-counter';dom.window.render(state);
 assert.ok(d.querySelector('#weather').textContent.includes('Dedicated circuit input'),'Measured dedicated-meter input retains its circuit label');
 delete state.heating.economics.copMethod;delete state.heating.economics.point.electricalMethod;dom.window.render(state);

 assert.equal(d.querySelector('#ceiling').textContent,'28.39 ct/kWh');
 assert.ok(d.querySelector('#entry').textContent.includes('26.39 ct/kWh'));
 assert.equal(d.querySelectorAll('#measured-points tr').length,1);
 assert.equal(d.querySelector('#curve'),null,'Retired provisional matrix removed');
 assert.equal(d.querySelector('#heating-control-link').getAttribute('href'),'/hook/heating_11543');
 assert.equal(d.querySelectorAll('#schedule tr').length,2);
 assert.equal(d.querySelectorAll('#schedule tr.current').length,1);
 assert.equal(calls[0].url,'/hook/lichtblick_123?view=state');
 assert.equal(calls[0].options.credentials,'same-origin');
 assert.equal(calls[0].options.cache,'no-store');
 assert.equal(d.querySelectorAll('#price-chart rect').length,2,'Historical prices, including negatives, drawn');
 assert.equal(d.querySelectorAll('#history-table tr').length,2,'Accessible provenance table');
 assert.equal(d.querySelector('#history-from').min,'2026-10-01','Contract boundary in date input');
 assert.ok(d.querySelector('#history-summary').textContent.includes('190 missing'));
 assert.ok([...d.querySelectorAll('#price-chart desc')].some(e=>e.textContent.includes('-2.500')),'Negative price tooltip');
 assert.equal(d.querySelector('#history-price'),null,'Retail/wholesale selector removed');
 assert.equal(d.querySelector('#history-show-market'),null,'Wholesale action removed');
 assert.ok(!d.querySelector('.legend').textContent.includes('SMARD'),'Wholesale legend removed');
 assert.ok(d.querySelector('#price-chart desc').textContent.includes('retail'));
 assert.ok(hover('price-chart',now-450,chart,70,970).includes('-2,500 ct/kWh'),'Price tooltip shows the negative value at the cursor');
 checkSeries('price-chart','lichtblick-quote',false);assert.equal(d.querySelectorAll('#price-chart rect').length,1,'Each price source can be isolated');assert.ok(!hover('price-chart',now-450,chart,70,970).includes('-2,500'),'Hidden quote absent from tooltip');checkSeries('price-chart','lichtblick-quote',true);
 assert.ok(hover('price-chart',now+300,chart,70,970).includes('no recorded interval'),'A timeline gap is explicit, never a fabricated zero');
 const priceRoot=d.querySelector('#price-chart');priceRoot.getScreenCTM=()=>({inverse:()=>({a:.5,b:0,c:0,d:.5,e:-50,f:-25})});const x=70+(now-450-chart.from)/(chart.to-chart.from)*900;priceRoot.dispatchEvent(new dom.window.MouseEvent('pointermove',{clientX:100+2*x,clientY:250}));assert.ok(d.querySelector('#chart-tooltip').textContent.includes('-2,500'),'Responsive SVG cursor coordinates use the screen transform');delete priceRoot.getScreenCTM;
 priceRoot.dispatchEvent(new dom.window.Event('focus'));priceRoot.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'End',bubbles:true}));assert.ok(d.querySelector('#chart-tooltip').textContent.includes('29,750'),'Keyboard selects another price interval');priceRoot.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape'}));assert.equal(d.querySelector('#chart-tooltip').hidden,true,'Escape hides tooltip');
 chart.points[1].source='<img src=x onerror=alert(1)>';d.querySelector('#history-show').click();await settle();hover('price-chart',now+1350,chart,70,970);assert.equal(d.querySelectorAll('#chart-tooltip img').length,0,'Tooltip source text is never HTML');assert.equal(d.querySelectorAll('#price-legend img').length,0,'Dataset labels are never HTML');chart.points[1].source='smard-reconstructed';d.querySelector('#history-show').click();await settle();

 const published=d.querySelector('#published-intervals');assert.equal(published.open,false,'Published table starts collapsed');
 published.querySelector('summary').click();await settle();assert.equal(published.open,true,'Click opens published table');
 d.querySelector('#history-range').value='contract';d.querySelector('#history-range').dispatchEvent(new dom.window.Event('change'));await settle();
 assert.equal(d.querySelector('#history-from').value,'2026-10-01','Since-contract preset');
 assert.ok(calls.some(c=>c.url.includes('view=price-history&from=2026-10-01')));
 payload=structuredClone(state);payload.recommendation={source:2,valid:true,powerPercent:0,validUntil:now+600,reason:'Gas preferred'};payload.heating.economics.source=2;
 payload.values.WeatherModelStatus='<img src=x onerror=alert(1)>';payload.debug='<script>alert(1)</script>';
 d.querySelector('#refresh').click();await settle();
 assert.equal(published.open,true,'Refresh preserves expanded table');
 published.querySelector('summary').click();await settle();assert.equal(published.open,false,'Click closes published table');
 assert.equal(d.querySelector('#source').textContent,'Gas');assert.ok(d.querySelector('#power').textContent.includes('50%')); // Economic candidate retained while gas is preferred.
 assert.ok(d.querySelector('#weather').textContent.includes('50%'),'Candidate shown even when gas chosen');
 assert.equal(d.querySelectorAll('img').length,0,'No injected markup');assert.equal(d.querySelectorAll('#debug script').length,0);
 payload.heating.economics=null;payload.heating.reason='Automatic gas fallback: No qualified point: Outside air 16.0°C has no tested point within ±3.0°C';
 payload.heating.conditions={updatedAt:now,outside:16,incoming:21.5,target:23,targetMinusIncoming:1.5,fanSpeed:90,airflowM3h:2000,temperatureToleranceC:3,requiredSupplyC:28,gasEfficiencyPercent:100};
 d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#source').textContent,'Comparison unavailable');
 assert.ok(d.querySelector('#reason').textContent.includes('Why comparison is unavailable:'));
 assert.ok(d.querySelector('#reason').textContent.includes('Outside air 16.0°C'));
 assert.ok(d.querySelector('#weather').textContent.includes('16.0 °C'),'Fallback keeps fresh outside reading visible');
 assert.ok(d.querySelector('#weather').textContent.includes('21.5 °C'),'Fallback keeps fresh intake reading visible');
 assert.ok(d.querySelector('#weather').textContent.includes('90%'),'Fan context is reviewable');
 assert.equal(d.querySelector('#ceiling').textContent,'Unavailable','No unsupported threshold fabricated');
 payload.heating.conditions.updatedAt=now-181;d.querySelector('#refresh').click();await settle();
 assert.ok(!d.querySelector('#weather').textContent.includes('21.5 °C'),'Expired conditions hidden');
 payload.values.WeatherModelValid=false;payload.values.PriceValid=false;payload.values.PriceAvailable=false;payload.recommendation.valid=false;payload.heating.economics=null;
 d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#source').textContent,'Comparison unavailable');assert.equal(d.querySelector('#ceiling').textContent,'Unavailable');assert.equal(d.querySelector('#price').textContent,'Unavailable');
 code=401;d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#dashboard').hidden,true,'Session expiry hides previous data');assert.equal(d.querySelectorAll('#price-chart rect').length,0,'Expired session clears old chart');assert.equal(d.querySelector('#login').hidden,false);
 assert.ok(d.querySelector('#status').textContent.includes('expired'));
 assert.equal(d.querySelector('#chart-tooltip').hidden,true,'Session expiry clears private tooltip');assert.equal(d.querySelector('#chart-tooltip').textContent,'','No stale tooltip values remain');d.querySelector('#price-chart').dispatchEvent(new dom.window.Event('focus'));assert.equal(d.querySelector('#chart-tooltip').hidden,true,'Cleared chart cannot reopen cached private values');
 code=200;payload=state;d.querySelector('#refresh').click();await settle();assert.equal(d.querySelector('#login').hidden,true);
 fail=true;d.querySelector('#refresh').click();await settle();assert.equal(d.querySelector('#dashboard').hidden,true,'Outage hides previous data');
 assert.equal(d.querySelector('#refresh').disabled,false,'Refresh recovers after failure');
 fail=false;payload=state;chart.wholesaleOnlyIntervals=1;chart.storedIntervals=3;chart.points.push({start:now-86400,end:now-85500,price:null,marketCt:10,source:'smard-wholesale',verified:false});
 d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#history-notice').hidden,false,'Partial retail history visibly explained even with prices today');
 assert.ok(d.querySelector('#history-notice-text').textContent.includes('import script'));
 assert.ok(!d.querySelector('#history-notice-text').textContent.includes('HistoricalTariffs'));
 assert.equal(d.querySelectorAll('#price-chart rect').length,2,'Wholesale-only rows are not rendered as retail prices');
 assert.ok(d.querySelector('#history-summary').textContent.includes('190 missing retail intervals'));
 assert.equal(d.querySelector('#history-table').closest('table').querySelectorAll('thead th').length,3,'Retail-only accessible table');
 payload.settings.consumptionHistoryEnabled=true;payload.settings.consumptionHistoryFrom='2022-10-01';payload.settings.consumptionHistoryThrough='2026-10-12';
 d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#consumption-panel').hidden,false,'Connected consumption panel shown');
 assert.equal(d.querySelector('#consumption-from').value,'2022-10-01','Prepared-period start');assert.equal(d.querySelector('#consumption-to').value,'2026-10-11','Exclusive prepared boundary converted to through date');
 assert.equal(d.querySelectorAll('#consumption-chart rect').length,1,'Consumption chart rendered');assert.ok(d.querySelector('#consumption-totals').textContent.includes('10.00 kWh'));
 assert.ok(d.querySelector('#consumption-references').textContent.includes('difference excluded'),'Partial bill residual explicitly excluded');
 assert.ok(hover('consumption-chart',now-3600,consumption,70,970).includes('11,000 kWh'),'Electricity cursor value is visible');checkSeries('consumption-chart','cleanedKWh',true);assert.equal(d.querySelectorAll('#consumption-chart rect').length,2,'Cleaned and reference kWh may be compared');checkSeries('consumption-chart','referenceKWh',false);assert.equal(d.querySelectorAll('#consumption-chart rect').length,1,'Either electricity dataset can be shown alone');assert.ok(hover('consumption-chart',now-3600,consumption,70,970).includes('10,000 kWh'));assert.ok(!d.querySelector('#chart-tooltip').textContent.includes('11,000'));checkSeries('consumption-chart','referenceKWh',true);checkSeries('consumption-chart','cleanedKWh',false);

 d.querySelector('#consumption-metric').value='tariffCostEuro';d.querySelector('#consumption-metric').dispatchEvent(new dom.window.Event('change'));await settle();assert.ok(d.querySelector('#consumption-chart desc').textContent.includes('3.300 EUR'),'Cost metric redraw');
 consumption.points[0].tariffCostEuro=null;consumption.totals.missingPriceIntervals=1;d.querySelector('#consumption-show').click();await settle();assert.equal(d.querySelectorAll('#consumption-chart rect').length,0,'Missing cost stays blank');assert.ok(d.querySelector('#consumption-status').textContent.includes('Incomplete'));
 consumption.references[0].invoice_number='<img src=x onerror=alert(1)>';d.querySelector('#consumption-show').click();await settle();assert.equal(d.querySelectorAll('#consumption-references img').length,0,'Invoice text does not become markup');
 code=401;d.querySelector('#consumption-show').click();await settle();assert.equal(d.querySelector('#dashboard').hidden,true,'Consumption endpoint session expiry hides dashboard');assert.equal(d.querySelectorAll('#consumption-table tr').length,0,'Expired consumption request clears prior table');code=200;
 chart.estimatedIntervals=1;chart.points[1].source='app-normalized-estimate';
 d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#estimate-notice').hidden,false,'Imported estimate qualification visible');
 assert.ok(d.querySelector('#history-summary').textContent.includes('1 imported estimates'));
 assert.ok(d.querySelector('#history-table').textContent.includes('Imported estimate, not tariff-confirmed'));
 assert.equal(d.title,'Verbrauch & Kosten','Provider-independent page name');
 assert.deepEqual([...d.querySelectorAll('[role=tab]')].map(e=>e.textContent),['Strom','Gas','Wasser','Total consumption','Heizung','Compare periods'],'Separate consumption, heating and comparison tabs');
 assert.equal(d.querySelector('#panel-strom').hidden,false);assert.equal(d.querySelector('#panel-gas').hidden,true);
 assert.equal(d.querySelector('#panel-heizung').hidden,true,'Heating comparison starts on a separate hidden panel');
 for(const id of ['source','power','ceiling','entry','margin','reason','calculation','weather','measured-points','retrieval','fetch-status','debug']) assert.equal(d.querySelector('#'+id).closest('[role=tabpanel]').id,'panel-heizung','Threshold data belongs to heating tab: '+id);
 for(const id of ['price','schedule','price-chart','consumption-chart']) assert.equal(d.querySelector('#'+id).closest('[role=tabpanel]').id,'panel-strom','Electricity price and consumption stay in Strom: '+id);
 d.querySelector('#tab-heizung').click();await settle();
 assert.equal(d.querySelector('#panel-heizung').hidden,false);assert.equal(d.querySelector('#panel-strom').hidden,true);
 assert.equal(d.querySelector('#tab-heizung').getAttribute('aria-selected'),'true');
 assert.equal(d.querySelector('#heating-price').textContent,d.querySelector('#price').textContent,'Live price is available beside the threshold');
 const priorCeiling=payload.values.EffectiveThresholdCt;payload.values.EffectiveThresholdCt=28.15;payload.heating.economics.exitEuro=.2815;payload.heating.economics.exitCt=28.15;
 const priorHistoryCalls=calls.filter(c=>/view=(price|consumption|gas)-history/.test(c.url)).length;
 d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#panel-heizung').hidden,false,'Refresh keeps heating tab selected');assert.equal(d.querySelector('#ceiling').textContent,'28.15 ct/kWh','Heating threshold updates on state refresh');
 assert.equal(calls.filter(c=>/view=(price|consumption|gas)-history/.test(c.url)).length,priorHistoryCalls,'Heating refresh does not request unrelated consumption histories');
 payload.values.EffectiveThresholdCt=priorCeiling;
 d.querySelector('#tab-heizung').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Home',bubbles:true}));await settle();
 assert.equal(d.activeElement.id,'tab-strom');assert.equal(d.querySelector('#panel-strom').hidden,false,'Home returns to Strom');

 payload.settings.gasHistoryEnabled=true;payload.settings.gasHistoryFrom='2022-05-30';payload.settings.gasHistoryThrough='2026-10-12';
 d.querySelector('#refresh').click();await settle();
 d.querySelector('#tab-gas').click();await settle();
 assert.equal(d.querySelector('#panel-strom').hidden,true);assert.equal(d.querySelector('#panel-gas').hidden,false);
 assert.equal(d.querySelector('#tab-gas').getAttribute('aria-selected'),'true');assert.equal(d.querySelector('#tab-strom').tabIndex,-1);
 assert.ok(calls.some(c=>c.url.includes('view=gas-history&from=2022-05-30')),'Gas API called after tab selection');
 assert.equal(d.querySelectorAll('#gas-chart rect').length,1);assert.ok(d.querySelector('#gas-totals').textContent.includes('4,00 m³'));
 assert.ok(hover('gas-chart',now-3600,gas,65,970).includes('4,000 m³'),'Gas cursor value and unit shown');
 assert.ok(d.querySelector('#gas-invoices').textContent.includes('Teilauswahl'),'Partial invoice is clearly labelled');
 gas.costsCalculationEnabled=true;gas.tariffs=[{from:'2026-07-01',through:null,unitGrossCt:10.48,basicAnnualGrossEuro:119.4,kwhPerM3:11.167,conversionEstimated:true,source:'Fixture supplier notice',conversionSource:'Last bill'}];
 Object.assign(gas.totals,{knownConvertedKWh:44.668,knownVariableCostEuro:4.68,knownFixedCostEuro:.33,knownCalculatedCostEuro:5.01,incompleteCostDays:0,estimatedConversionDays:1});
 Object.assign(gas.points[0],{knownConvertedKWh:44.668,knownCalculatedCostEuro:5.01,unitGrossCtMin:10.48,unitGrossCtMax:10.48,qualityFlags:4096});
 d.querySelector('#gas-range').value='year';d.querySelector('#gas-range').dispatchEvent(new dom.window.Event('change'));d.querySelector('#gas-show').click();await settle();
 assert.ok(calls.some(c=>c.url.includes('view=gas-history&from=2026-01-01')),'This year requests calendar-year costs');
 assert.ok(d.querySelector('#gas-totals').textContent.includes('5,01 EUR'),'Calculated current-year subtotal shows even without any whole invoice');
 assert.ok(d.querySelector('#gas-tariffs').textContent.includes('10,48'),'Dated tariff displayed');
 d.querySelector('#gas-metric').value='knownCalculatedCostEuro';d.querySelector('#gas-metric').dispatchEvent(new dom.window.Event('change'));
 assert.ok(d.querySelector('#gas-chart desc').textContent.includes('5,01 EUR'),'Cost chart plots independently calculated euro subtotal');
 gas.invoices[0].from='<img src=x onerror=alert(1)>';d.querySelector('#gas-show').click();await settle();
 assert.equal(d.querySelectorAll('#gas-invoices img').length,0,'Gas invoice text never becomes HTML');
 d.querySelector('#tab-gas').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await settle();
 assert.equal(d.querySelector('#panel-wasser').hidden,false);assert.equal(d.querySelector('#panel-gas').hidden,true);assert.equal(d.activeElement.id,'tab-wasser','Keyboard focus follows selected tab');
 assert.equal(d.querySelectorAll('#water-table tr').length,3,'House, garden and well remain separate');
 assert.ok(d.querySelector('#water-status').textContent.includes('Hauptzähler enthält Haus und Garten'),'Nested garden is explicit');
 assert.equal(d.querySelector('#water-resolution').value,'daily','Water defaults to separate days');assert.equal(d.querySelector('#water-metric').value,'water','Water defaults to consumption including the free well');assert.ok(calls.some(c=>c.url.includes('view=water-history')&&c.url.includes('resolution=daily')),'Opening water requests daily data');assert.ok(d.querySelector('#water-table').textContent.includes('Brunnenwasser'));assert.equal(d.querySelectorAll('#water-chart rect').length,4,'Two sources on two days produce separate stacked bars');
 assert.ok(hover('water-chart',now-36*3600,water.electronic).includes('1,000 m³'),'Daily water tooltip follows the first day');
 const waterRoot=d.querySelector('#water-chart');waterRoot.getBoundingClientRect=()=>({left:100,top:50,width:500,height:220,right:600,bottom:270});const tap=new dom.window.MouseEvent('pointerdown',{bubbles:true,clientX:475,clientY:132.5});Object.defineProperty(tap,'pointerType',{value:'touch'});waterRoot.dispatchEvent(tap);assert.ok(d.querySelector('#chart-tooltip').textContent.includes('2,000 m³'),'Touch uses responsive letterboxed SVG coordinates');const leaveTouch=new dom.window.Event('pointerleave');Object.defineProperty(leaveTouch,'pointerType',{value:'touch'});waterRoot.dispatchEvent(leaveTouch);assert.equal(d.querySelector('#chart-tooltip').hidden,false,'Touch tooltip remains available after finger release');d.body.dispatchEvent(new dom.window.MouseEvent('pointerdown',{bubbles:true}));assert.equal(d.querySelector('#chart-tooltip').hidden,true,'Touch outside chart closes tooltip');

 const summaryBefore=d.querySelector('#water-summary').textContent;d.querySelector('#water-legend input[data-series="well"]').focus();checkSeries('water-chart','well',false);assert.equal(d.activeElement.dataset.series,'well','Dataset redraw retains keyboard focus');assert.equal(d.querySelectorAll('#water-chart rect').length,2,'Main water can be displayed alone');assert.ok(!hover('water-chart',now-12*3600,water.electronic).includes('Brunnenwasser'),'Deselected dataset absent from tooltip');assert.equal(d.querySelector('#water-summary').textContent,summaryBefore,'Chart filters do not alter source totals');
 checkSeries('water-chart','well',true);checkSeries('water-chart','house',false);assert.equal(d.querySelectorAll('#water-chart rect').length,2,'Well water can be displayed alone');assert.ok(hover('water-chart',now-12*3600,water.electronic).includes('2,000 m³'));assert.ok(!d.querySelector('#chart-tooltip').textContent.includes('Hauptwasser'),'Hidden main value absent');
 d.querySelector('#water-show').click();await settle();assert.equal(d.querySelector('#water-legend input[data-series="house"]').checked,false,'Selections survive data reload');assert.equal(d.querySelectorAll('#water-chart rect').length,2,'Reload retains isolated dataset');
 d.querySelector('#water-chart').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Home'}));assert.ok(d.querySelector('#chart-tooltip').textContent.includes('1,000 m³'));d.querySelector('#water-chart').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowRight'}));assert.ok(d.querySelector('#chart-tooltip').textContent.includes('2,000 m³'),'Arrow keys move between periods');d.querySelector('#water-chart').dispatchEvent(new dom.window.Event('pointerleave'));assert.equal(d.querySelector('#chart-tooltip').hidden,true);
 d.querySelectorAll('#water-legend button')[1].click();assert.equal(d.querySelectorAll('#water-chart rect').length,0,'All datasets can be cleared');assert.ok(d.querySelector('#water-chart').textContent.includes('Select a dataset'));
 water.electronic.manualGardenPeriods=[{start:now-2*86400,end:now-86400,from:'Fixture start',through:'Fixture end',m3:.4,wholePeriodSelected:true,source:'Fixture manual garden'}];d.querySelector('#water-show').click();await settle();checkSeries('water-chart','garden',true);assert.equal(d.querySelectorAll('#water-chart rect').length,1,'Complete manual garden period can be viewed on its own');assert.ok(hover('water-chart',now-36*3600,water.electronic).includes('0,400 m³'));assert.ok(hover('water-chart',now-12*3600,water.electronic).includes('Not recorded'),'No manual volume is interpolated to another day');checkSeries('water-chart','house',true);assert.equal(d.querySelector('#water-legend input[data-series="garden"]').checked,false,'Main and included garden are not counted together');delete water.electronic.manualGardenPeriods;d.querySelector('#water-legend button').click();

 d.querySelector('#water-metric').value='cost';d.querySelector('#water-metric').dispatchEvent(new dom.window.Event('change'));assert.equal(d.querySelectorAll('#water-chart rect').length,3,'Daily costs show two main bars plus the adjustment, with no charge for the well');
 d.querySelectorAll('#water-legend button')[1].click();checkSeries('water-chart','well',true);assert.ok(hover('water-chart',now-12*3600,water.electronic).includes('0,000 EUR'),'Zero-cost dataset still has a working cursor tooltip');assert.ok(d.querySelector('#water-chart').textContent.includes('values are zero'));d.querySelector('#water-legend button').click();
 d.querySelector('#water-metric').value='water';d.querySelector('#water-metric').dispatchEvent(new dom.window.Event('change'));assert.equal(d.querySelectorAll('#water-chart rect').length,4,'Daily main water and well are stacked; manual garden is already included');
 d.querySelector('#tab-total').click();await settle();
 assert.equal(d.querySelectorAll('#total-table tr').length,5,'All consumption streams listed for the same dates');
 assert.equal(d.querySelectorAll('#total-chart rect').length,4,'Cost stack contains positive and negative values, well cost zero');
 assert.ok(d.querySelector('#total-status').textContent.includes('Incomplete coverage'));assert.ok(d.querySelector('#total-summary').textContent.includes('12,00 EUR'));
 assert.ok([...d.querySelectorAll('#total-chart desc')].some(e=>e.textContent.includes('-2,000 EUR')),'Negative electricity costs retain signed stack');
 assert.ok(hover('total-chart',now-3600,total).includes('-2,000 EUR'),'Combined tooltip preserves signed values');
 for(const key of ['gas','house','garden','well'])checkSeries('total-chart',key,false);assert.equal(d.querySelectorAll('#total-chart rect').length,1,'Any combined dataset can be isolated');assert.ok(hover('total-chart',now-3600,total).includes('Strom'));assert.ok(!d.querySelector('#chart-tooltip').textContent.includes('Hauptwasser'));d.querySelector('#total-show').click();await settle();assert.equal(d.querySelectorAll('#total-chart rect').length,1,'Combined data refresh preserves dataset selection');d.querySelector('#total-legend button').click();

 d.querySelector('#total-metric').value='energy';d.querySelector('#total-metric').dispatchEvent(new dom.window.Event('change'));assert.equal(d.querySelectorAll('#total-chart rect').length,2,'Energy stacks only electricity and gas kWh');
 d.querySelector('#total-metric').value='water';d.querySelector('#total-metric').dispatchEvent(new dom.window.Event('change'));assert.equal(d.querySelectorAll('#total-chart rect').length,2,'Total water stacks main and well without counting garden twice');
 d.querySelector('#total-from').value='2026-01-01';d.querySelector('#total-to').value='2026-06-30';d.querySelector('#total-show').click();await settle();
 assert.ok(calls.some(c=>c.url.includes('view=total-consumption&from=2026-01-01&to=2026-06-30')),'Combined date selection requests one common period');
 d.querySelector('#refresh').click();await settle();assert.equal(d.querySelector('#panel-total').hidden,false,'Refresh retains combined tab');assert.equal(d.querySelector('#total-to').value,'2026-06-30','Custom range survives refresh');
 total.streams.garden.error='<img src=x onerror=alert(1)>';d.querySelector('#total-show').click();await settle();assert.equal(d.querySelectorAll('#total-table img').length,0,'Combined coverage text stays text');
 invalidUtilityBody=true;d.querySelector('#total-show').click();await settle();assert.ok(d.querySelector('#total-status').textContent.includes('Check Symcon messages for the PHP error'),'Non-JSON fatal response shows an actionable server error');assert.equal(d.querySelectorAll('#total-table tr').length,0,'Invalid response clears stale totals');invalidUtilityBody=false;
 code=401;d.querySelector('#total-show').click();await settle();assert.equal(d.querySelector('#dashboard').hidden,true);assert.equal(d.querySelectorAll('#total-table tr').length,0,'Expired total request clears private totals');code=200;d.querySelector('#refresh').click();await settle();
 d.querySelector('#tab-gas').click();await settle();d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#panel-gas').hidden,false,'Refresh preserves tab selection');
 code=401;d.querySelector('#gas-show').click();await settle();
 assert.equal(d.querySelector('#dashboard').hidden,true,'Gas session expiry hides all tabs');assert.equal(d.querySelectorAll('#gas-invoices tr').length,0,'Expired gas request clears gas invoices');
 code=200;d.querySelector('#refresh').click();await settle();
 payload.settings.gasHistoryEnabled=false;d.querySelector('#refresh').click();await settle();
 assert.equal(d.querySelector('#gas-controls').hidden,true);assert.equal(d.querySelectorAll('#gas-table tr').length,0,'Disconnected gas clears previous data');

  const previousFetch = dom.window.fetch;
  const comparisonRequests = [];
  const valuesByYear = {2022:[102,32,23,25], 2023:[94,29,21,22], 2024:[88,26,18,19], 2025:[82,24,15,16]};
  let partialCostYear, missingCostYear, zeroCostYear, comparisonUnauthorized = false, comparisonPending;
  dom.window.fetch = async (url, options) => {
    const query = new URL(url, dom.window.location.href).searchParams;
    const view = query.get('view');
    if (view === 'state') return previousFetch(url, options);
    comparisonRequests.push({query, options});
    if (comparisonPending) await comparisonPending;
    if (comparisonUnauthorized) return {status:401, ok:false};
    const start = query.get('from');
    const year = Number(start.slice(0, 4));
    const [kWh, electricityCost, m3, gasCost] = valuesByYear[year];
    const from = Date.parse(start + 'T00:00:00+01:00') / 1000;
    const to = from + 7 * 86400;
    assert.equal(query.get('to'), year + '-12-07');
    let data;
    if (view === 'consumption-history') {
      const missingPriceIntervals = year === missingCostYear ? 672 : year === partialCostYear ? 5 : 0;
      data = {totals:{coveredSeconds:to-from, requestedSeconds:to-from, knownCleanedKWh:kWh,
        knownTariffCostEuro:year === zeroCostYear ? 0 : electricityCost, missingEnergyIntervals:0, missingPriceIntervals},
        points:[{intervals:672, missingEnergyIntervals:0, knownPriceIntervals:672-missingPriceIntervals}]};
    } else if (view === 'gas-history') {
      const points = Array.from({length:7}, (_, index) => ({start:from+index*86400, end:from+(index+1)*86400, observedM3:m3/7, unitGrossCtMin:10}));
      data = {from, to, totals:{knownObservedM3:m3, knownCalculatedCostEuro:gasCost, missingObservationDays:0,
        resetIntervalDays:0, incompleteCostDays:0, estimatedConversionDays:0}, points};
    } else if (view === 'water-history') {
      data = {electronic:{to, streams:{
        house:{totals:{knownM3:3, knownCostEuro:11, completeVolume:true, completeCost:true}},
        garden:{referenceOnlyVolume:true, totals:{knownM3:1, knownCostEuro:-1, completeCost:true}},
        well:{totals:{knownM3:3, knownCostEuro:0, completeVolume:true, completeCost:true}}
      }}};
    } else {
      throw new Error('Unexpected comparison request: ' + view);
    }
    return {status:200, ok:true, json:async () => data};
  };

  const compare = id => d.getElementById('period-compare-' + id);
  const comparisonRows = () => Array.from(compare('body').rows);
  const figure = (row, column) => comparisonRows()[row].cells[column].querySelector('strong').textContent;
  const change = (row, column) => comparisonRows()[row].cells[column].querySelector('small').textContent;
  d.getElementById('tab-compare').click();
  assert.equal(comparisonRequests.length, 0, 'Entering Compare periods does not read historical archives');
  const changeInput = (id, value) => {
    const input = compare(id);
    input.value = value;
    input.dispatchEvent(new dom.window.Event('input', {bubbles:true}));
  };
  changeInput('from', '2025-12-01');
  changeInput('to', '2025-12-07');
  assert.equal(compare('reference').value, '2024-12-01');
  assert.equal(compare('repeat').value, 'yearly');
  assert.match(compare('preview').textContent, /1–7 Dec 2022.*1–7 Dec 2023.*1–7 Dec 2024/);
  compare('show').click();
  await settle();
  assert.equal(comparisonRequests.length, 8, 'Each period reads just the two selected utilities');
  assert.ok(comparisonRequests.every(({query, options}) => query.get('view') !== 'water-history' && options.method === 'GET'));
  assert.deepEqual(Array.from(compare('head').cells).slice(1).map(cell => cell.textContent.slice(-4)), ['2022','2023','2024','2025']);
  assert.equal(figure(0,4), '82');
  assert.equal(change(0,1), '—');
  assert.equal(change(0,2), '-7.8%');
  assert.equal(change(0,4), '-6.8%');
  assert.equal(figure(2,4), '15');
  assert.equal(change(2,4), '-16.7%');
  assert.equal(figure(4,4), '€40.00');
  assert.equal(change(4,4), '-11.1%');

  partialCostYear = 2025;
  compare('show').click();
  await settle();
  assert.equal(change(0,4), '-6.8%', 'Missing prices do not qualify a complete consumption comparison');
  assert.equal(change(1,4), '-7.7% · Partial data', 'Current cost subtotal still gives a visibly qualified percentage');
  assert.equal(change(4,4), '-11.1% · Partial data', 'Combined cost change is qualified if a selected utility is partial');

  partialCostYear = 2024;
  compare('show').click();
  await settle();
  assert.equal(change(1,4), '-7.7% · Partial data', 'An incomplete earlier period qualifies a complete current cost');
  assert.equal(change(4,4), '-11.1% · Partial data', 'An incomplete earlier total qualifies the total percentage');

  partialCostYear = undefined;
  missingCostYear = 2024;
  compare('show').click();
  await settle();
  assert.equal(change(1,4), '—', 'An unavailable earlier cost cannot give a percentage');
  missingCostYear = undefined;
  zeroCostYear = 2024;
  compare('show').click();
  await settle();
  assert.equal(change(1,4), '—', 'A zero earlier cost cannot give a percentage');

  const control = (name, value) => compare('form').querySelector(`input[name="${name}"][value="${value}"]`);
  control('utility','electricity').click();
  control('utility','gas').click();
  control('utility','water').click();
  control('metric','cost').click();
  assert.equal(compare('results').hidden, true, 'Filters clear stale values');
  const waterRequestIndex = comparisonRequests.length;
  compare('show').click();
  await settle();
  assert.equal(comparisonRows().length, 1, 'Consumption and Cost can be selected independently');
  assert.equal(figure(0,4), '6', 'Water sums main and well without double-counting included garden');
  assert.ok(comparisonRequests.slice(waterRequestIndex).every(({query}) => query.get('view') === 'water-history'));

  let releaseComparison;
  comparisonPending = new Promise(resolve => { releaseComparison = resolve; });
  compare('show').click();
  changeInput('count','2');
  releaseComparison();
  comparisonPending = null;
  await settle();
  assert.equal(compare('results').hidden, true, 'A stale response cannot restore a previous selection');
  assert.equal(compare('show').disabled, false);

  comparisonUnauthorized = true;
  compare('show').click();
  await settle();
  assert.equal(d.getElementById('dashboard').hidden, true, 'Expired comparison requests hide private data');
  assert.equal(comparisonRows().length, 0);

 assert.ok(calls.every(c=>c.options.method==='GET'),'No commands or external requests');
 dom.window.close();console.log('LichtBlick page display, injection, refresh and session-expiry checks passed.');
})().catch(e=>{dom.window.close();console.error(e);process.exitCode=1;});

