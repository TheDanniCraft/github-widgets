import {test} from 'node:test';
import assert from 'node:assert/strict';
import profileViews,{renderWidget} from './widgets/profile-views.mjs';
import {weekDays} from './days.mjs';
import {themes} from './themes.mjs';
import {sqliteStore} from './stores.mjs';

const options=params=>({...profileViews.options(params),username:params.get('username')||''});

test('seven-day window crosses month/year boundaries and zero-fills missing days',async()=>{
  assert.deepEqual(weekDays('2026-01-03'),['2025-12-28','2025-12-29','2025-12-30','2025-12-31','2026-01-01','2026-01-02','2026-01-03']);
  const store=sqliteStore(':memory:');
  try {
    await store.hit('alice','2025-12-27',true);
    await store.hit('alice','2025-12-31',true);
    const stats=await store.hit('alice','2026-01-03',true);
    assert.equal(stats.total,3);
    const svg=renderWidget(stats.total,stats.today,{},stats.history,'2026-01-03');
    assert.match(svg,/Last seven UTC days: 0, 0, 0, 1, 0, 0, 1/);
    assert.match(svg,/\+2 this week, 3 total/);
    assert.doesNotMatch(svg,/<rect[^>]+width="210"/);
    assert.equal((svg.match(/<rect /g)||[]).length,2);
    assert.doesNotMatch(svg,/NaN|Infinity/);
  } finally {await store.close();}
});

test('empty history produces a valid transparent empty chart',()=>{
  const svg=renderWidget(0,0,{},[],'2026-01-03');
  assert.doesNotMatch(svg,/<rect|NaN|Infinity/);
  assert.match(svg,/\+0 this week, 0 total/);
});

test('shared named palettes, obsolete mode ignored, and username escaping',()=>{
  for(const [theme,palette] of Object.entries(themes)) {
    const config=options(new URLSearchParams({theme,username:'DanielTrui'}));
    assert.equal(config.accent,palette.accent);
    assert.match(renderWidget(1,1,config),/@DanielTrui/);
    assert.ok(renderWidget(1,1,config).includes(palette.text));
    assert.equal('preview' in palette,false);
    assert.equal('background' in palette,false);
    assert.doesNotMatch(renderWidget(0,0,config),/<rect|<image|<foreignObject|background/);
    assert.deepEqual(options(new URLSearchParams({theme,mode:'light'})),options(new URLSearchParams({theme})));
  }
  assert.equal(options(new URLSearchParams('theme=light')).theme,'classic');
  assert.equal(options(new URLSearchParams('theme=unknown')).theme,'classic');
  const svg=renderWidget(0,0,{username:'<script>&'});
  assert.doesNotMatch(svg,/<script>/);
  assert.match(svg,/&lt;script&gt;&amp;/);
});
